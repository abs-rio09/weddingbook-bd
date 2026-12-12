import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { loadGuestKeys, open, tokenDigest } from "@/server/guest/crypto";
import { AmbiguousProviderError, type PaymentAdapter } from "@/server/payment/adapter";
import { fakeGateway } from "@/server/payment/fake";
import { bdtToMinor, minorToBdt } from "@/server/payment/money";
import { actorFor, createPaymentService, newTranId, PaymentDbError, type Evidence, type PaymentStore } from "@/server/payment/service";
import { SSLCOMMERZ_SANDBOX, sslcommerzSandbox, toEvidence } from "@/server/payment/sslcommerz";

const k = () => randomBytes(32).toString("base64url");
const keys = loadGuestKeys({ WB_GUEST_OTP_HMAC_KEY: k(), WB_CONTACT_LOOKUP_HMAC_KEY: k(), WB_CSRF_KEY: k(), WB_DATA_KEYSET: `1:${k()}` });
const U = (n: number) => `${n}${n}${n}${n}${n}${n}${n}${n}-${n}${n}${n}${n}-4${n}${n}${n}-8${n}${n}${n}-${String(n).repeat(12)}`;
const KEY = "payment-key-000000001";
const ORIGIN = "http://localhost:3100";
const dir = mkdtempSync(join(tmpdir(), "wb-fake-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

function store(over: Partial<PaymentStore> = {}) {
  const applied: Evidence[] = [];
  const s: PaymentStore & { applied: Evidence[] } = {
    applied,
    start: vi.fn(async (_b, _a, _p, tranId) => ({
      attemptId: U(1), status: "initiated" as const, created: true, merchantTranId: tranId, expectedMinor: "255000",
      sessionCiphertext: null,
    })),
    sessionSet: vi.fn(async () => {}),
    initiationUnknown: vi.fn(async () => {}),
    status: vi.fn(async () => ({
      captureStatus: "none" as const, allocationStatus: "none" as const, refundStatus: "none" as const, reviewRequired: false,
      verifiedAdvanceMinor: "0", outstandingMinor: "255000", allowedActions: ["pay_advance" as const], attempts: [],
    })),
    apply: vi.fn(async (_p, _s, e: Evidence) => { applied.push(e); return { outcome: "allocated" }; }),
    dueChecks: vi.fn(async () => []),
    adminRecheck: vi.fn(async () => ({ queued: true })),
    adminRefund: vi.fn(async () => ({ id: U(2), status: "requested" as const, requestedMinor: "100", verifiedMinor: null })),
    adminResolve: vi.fn(async () => ({ status: "resolved" })),
    ...over,
  };
  return s;
}
const customer = actorFor("customer", U(5));

describe("money", () => {
  it("converts exactly between poisha and BDT strings", () => {
    expect(minorToBdt(BigInt(255000))).toBe("2550.00");
    expect(minorToBdt(BigInt(5))).toBe("0.05");
    expect(bdtToMinor("2550")).toBe(BigInt(255000));
    expect(bdtToMinor("2550.5")).toBe(BigInt(255050));
    for (const bad of ["-1", "1e3", "2550.001", "02", "", "abc", "1,000"]) expect(bdtToMinor(bad)).toBeNull();
    expect(() => minorToBdt(BigInt(-1))).toThrow();
  });
  it("makes alphanumeric 20-character transaction ids without contact data", () => {
    const ids = new Set(Array.from({ length: 50 }, newTranId));
    expect(ids.size).toBe(50);
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9]{20}$/);
  });
});

describe("fake gateway", () => {
  const key = Buffer.from(k());
  it("signs validation ids and rejects forged or foreign ones", async () => {
    const g = fakeGateway({ key, dir });
    await g.adapter.createSession({ tranId: "TRANFAKE000000000001", amountMinor: BigInt(255000), origin: ORIGIN });
    expect(await g.adapter.query("TRANFAKE000000000001")).toBeNull();  // open: not conclusive
    const form = g.pay("TRANFAKE000000000001", "success")!;
    expect(form).toMatchObject({ amount: "2550.00", currency: "BDT", status: "VALID" });
    expect(await g.adapter.validate(form.val_id)).toMatchObject({
      tranId: "TRANFAKE000000000001", status: "captured", amountMinor: BigInt(255000), currency: "BDT", riskLevel: 0,
    });
    expect(await g.adapter.validate(`${form.val_id.split(".")[0]}.forged`)).toBeNull();
    expect(await fakeGateway({ key: Buffer.from(k()), dir }).adapter.validate(form.val_id)).toBeNull();
    expect(g.pay("TRANFAKE000000000001", "fail")).toBeNull();  // a finished transaction cannot change
  });
  it("supports wrong-amount and risky captures for local tests", async () => {
    const g = fakeGateway({ key, dir });
    await g.adapter.createSession({ tranId: "TRANFAKE000000000002", amountMinor: BigInt(255000), origin: ORIGIN });
    const form = g.pay("TRANFAKE000000000002", "success", { amount: "100.00", risk: 1 })!;
    expect(await g.adapter.query("TRANFAKE000000000002")).toMatchObject({ amountMinor: BigInt(10000), riskLevel: 1 });
    expect(form.amount).toBe("100.00");
  });
});

describe("payment service", () => {
  const adapter = (over: Partial<PaymentAdapter> = {}): PaymentAdapter => ({
    provider: "fake",
    createSession: vi.fn(async ({ tranId }) => ({ url: `${ORIGIN}/pay/${tranId}`, expiresAt: new Date(Date.now() + 60_000) })),
    validate: vi.fn(async () => null),
    query: vi.fn(async () => null),
    ...over,
  });

  it("starts an attempt, seals the hosted session and returns its URL", async () => {
    const s = store();
    const a = adapter();
    const out = await createPaymentService(s, a, keys, ORIGIN).start(U(3), customer, KEY);
    expect(out.status).toBe(200);
    const url = (out.body as { hostedCheckoutUrl: string }).hostedCheckoutUrl;
    const [attempt, ct] = (s.sessionSet as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(attempt).toBe(U(1));
    expect(open(keys, "payment-session", ct)).toBe(url);
    expect(ct).not.toContain("pay/");
  });
  it("answers 202 and records an unknown initiation when the provider is ambiguous", async () => {
    const s = store();
    const out = await createPaymentService(s, adapter({
      createSession: async () => { throw new AmbiguousProviderError("timeout"); },
    }), keys, ORIGIN).start(U(3), customer, KEY);
    expect(out).toMatchObject({ status: 202, body: { status: "initiated" } });
    expect(s.initiationUnknown).toHaveBeenCalledWith(U(1), "session_ambiguous");
  });
  it("returns the existing attempt without a second provider call", async () => {
    const sealed = (await import("@/server/guest/crypto")).seal(keys, "payment-session", `${ORIGIN}/pay/x`);
    const a = adapter();
    const out = await createPaymentService(store({
      start: async () => ({ attemptId: U(1), status: "pending", created: false, merchantTranId: "T".repeat(20), sessionCiphertext: sealed.ciphertext }),
    }), a, keys, ORIGIN).start(U(3), customer, KEY);
    expect(out).toMatchObject({ status: 200, body: { hostedCheckoutUrl: `${ORIGIN}/pay/x` } });
    expect(a.createSession).not.toHaveBeenCalled();
  });
  it("maps database errors and validates ids and keys", async () => {
    const svc = (e: string) => createPaymentService(store({ start: async () => { throw new PaymentDbError(e); } }), adapter(), keys, ORIGIN);
    expect((await svc("WB424").start(U(3), customer, KEY)).code).toBe("INVALID_STATE");
    expect((await svc("P0002").start(U(3), customer, KEY)).code).toBe("NOT_FOUND");
    expect((await svc("P0002").start("not-a-uuid", customer, KEY)).code).toBe("NOT_FOUND");
    expect((await svc("P0002").start(U(3), customer, "short")).code).toBe("INVALID_INPUT");
  });
  it("never trusts the provider form: it applies only independently validated evidence", async () => {
    const s = store();
    const validated = { tranId: "T".repeat(20), status: "captured" as const, validationId: "V1", bankTranId: "B1",
      amountMinor: BigInt(255000), currency: "BDT", riskLevel: 0 };
    const svc = createPaymentService(s, adapter({ validate: async () => validated }), keys, ORIGIN);
    await svc.providerPost("ipn", { tran_id: "T".repeat(20), val_id: "V1", amount: "999999.00", status: "VALID" });
    expect(s.applied[0]).toMatchObject({ amountMinor: BigInt(255000), status: "captured" });
    // A validation id belonging to another transaction is never applied.
    expect((await svc.providerPost("ipn", { tran_id: "X".repeat(20), val_id: "V1" })).outcome).toBe("transaction_mismatch");
    expect(s.applied).toHaveLength(1);
    expect((await svc.providerPost("ipn", { status: "VALID" })).ok).toBe(false);
  });
  it("records 'unavailable' when the provider cannot validate now", async () => {
    const s = store();
    await createPaymentService(s, adapter(), keys, ORIGIN).providerPost("return", { tran_id: "T".repeat(20), val_id: "V1" });
    expect(s.applied[0]).toMatchObject({ status: "unavailable", amountMinor: null });
  });
  it("polls due attempts of its own provider only", async () => {
    const s = store({ dueChecks: async () => [
      { attemptId: U(1), provider: "fake", merchantTranId: "T".repeat(20) },
      { attemptId: U(2), provider: "sslcommerz", merchantTranId: "S".repeat(20) },
    ] });
    const a = adapter();
    expect(await createPaymentService(s, a, keys, ORIGIN).pollOnce()).toEqual(["allocated"]);
    expect(a.query).toHaveBeenCalledTimes(1);
  });
  it("validates admin inputs", async () => {
    const s = store();
    const svc = createPaymentService(s, adapter(), keys, ORIGIN);
    expect((await svc.adminRecheck(U(5), U(1), { reason: "check" }, KEY)).status).toBe(202);
    expect((await svc.adminRecheck(U(5), U(1), {}, KEY)).code).toBe("INVALID_INPUT");
    expect((await svc.adminRefund(U(5), U(1), { providerReference: "R1", amountMinor: "0", reason: "x" }, KEY)).code).toBe("INVALID_INPUT");
    expect((await svc.adminRefund(U(5), U(1), { providerReference: "R1", amountMinor: "100", reason: "x" }, KEY)).status).toBe(200);
    expect((await svc.adminResolve(U(5), U(1), { resolutionCode: "made_up", evidenceId: U(2), reason: "x" }, KEY)).code)
      .toBe("INVALID_INPUT");
    expect((await svc.adminResolve(U(5), U(1), { resolutionCode: "verified_no_funds", evidenceId: U(2), reason: "x" }, KEY)).status)
      .toBe(200);
  });
  it("binds guests by grant digest only", () => {
    expect(actorFor("guest", "tok")).toEqual({ authUserId: null, grantDigest: tokenDigest("tok") });
  });
});

describe("sslcommerz sandbox adapter", () => {
  it("is fixed to the sandbox host and maps validation records", async () => {
    const calls: string[] = [];
    const fetchMock = vi.fn(async (url: URL | RequestInfo) => {
      calls.push(String(url));
      return new Response(JSON.stringify({ status: "VALID", tran_id: "T".repeat(20), val_id: "V1", amount: "2550.00",
        currency: "BDT", bank_tran_id: "B1", risk_level: "0" }));
    }) as unknown as typeof fetch;
    const a = sslcommerzSandbox({ storeId: "store", storePassword: "pw", fetch: fetchMock });
    expect(await a.validate("V1")).toMatchObject({ status: "captured", amountMinor: BigInt(255000), riskLevel: 0 });
    expect(calls[0].startsWith(`${SSLCOMMERZ_SANDBOX}/validator/api/validationserverAPI.php?`)).toBe(true);
  });
  it("treats network errors as unavailable and unknown session outcomes as ambiguous", async () => {
    const broken = (async () => { throw new Error("down"); }) as unknown as typeof fetch;
    const a = sslcommerzSandbox({ storeId: "s", storePassword: "p", fetch: broken });
    expect(await a.validate("V1")).toBeNull();
    await expect(a.createSession({ tranId: "T".repeat(20), amountMinor: BigInt(1), origin: ORIGIN })).rejects.toBeInstanceOf(AmbiguousProviderError);
  });
  it("keeps pending statuses unresolved and bounds risk", () => {
    expect(toEvidence({ tran_id: "T", status: "PENDING" })).toBeNull();
    expect(toEvidence({ tran_id: "T", status: "VALID", amount: "1.00", currency: "BDT", risk_level: "7x" })?.riskLevel).toBe(1);
    expect(toEvidence({ tran_id: "T", status: "FAILED" })?.status).toBe("failed");
  });
});

describe("payment robustness", () => {
  const base: PaymentAdapter = {
    provider: "fake",
    createSession: async () => ({ url: ORIGIN, expiresAt: new Date() }),
    validate: async () => null,
    query: async (tranId) => ({ tranId, status: "captured", validationId: null, bankTranId: "B", amountMinor: BigInt(1), currency: "BDT", riskLevel: 0 }),
  };
  it("treats a capture without a validation id as not conclusive", async () => {
    const s = store();
    await createPaymentService(s, base, keys, ORIGIN).providerPost("ipn", { tran_id: "T".repeat(20) });
    expect(s.applied[0].status).toBe("unavailable");
  });
  it("keeps polling other attempts when one fails", async () => {
    let n = 0;
    const s = store({
      dueChecks: async () => [1, 2].map((i) => ({ attemptId: U(i), provider: "fake", merchantTranId: String(i).repeat(20) })),
      apply: async () => { if (n++ === 0) throw new Error("db"); return { outcome: "allocated" }; },
    });
    expect(await createPaymentService(s, base, keys, ORIGIN).pollOnce()).toEqual(["error", "allocated"]);
  });
});
