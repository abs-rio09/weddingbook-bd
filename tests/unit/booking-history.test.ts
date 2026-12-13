import { randomBytes } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { loadGuestKeys, seal } from "@/server/guest/crypto";
import {
  createHistoryService, decodeCursor, encodeCursor, HistoryDbError, maskEmail, maskName, maskPhone, type HistoryStore,
} from "@/server/history/service";

const k = () => randomBytes(32).toString("base64url");
const keys = loadGuestKeys({ WB_GUEST_OTP_HMAC_KEY: k(), WB_CONTACT_LOOKUP_HMAC_KEY: k(), WB_CSRF_KEY: k(), WB_DATA_KEYSET: `1:${k()}` });
const U = (n: number) => `${n}${n}${n}${n}${n}${n}${n}${n}-${n}${n}${n}${n}-4${n}${n}${n}-8${n}${n}${n}-${String(n).repeat(12)}`;
const ct = (field: string, v: string) => seal(keys, `booking-contact:${field}`, v).ciphertext;

const detail = {
  id: U(1), reference: "WB-ABCDEF123456", status: "pending_payment" as const, eventDate: "2027-02-10", eventType: "wedding",
  guestCount: null, eventCity: { id: U(2), nameEn: "Dhaka", nameBn: "ঢাকা" }, worker: { id: U(3), slug: "demo", displayName: "Demo" },
  offer: { title: "Demo offer", version: 1 }, amounts: { totalMinor: "900000", advanceMinor: "270000", balanceMinor: "630000", currency: "BDT" as const },
  holdExpiresAt: "2027-01-01T00:15:00Z", confirmedAt: null, cancelledAt: null, reviewRequired: false, createdAt: "2027-01-01T00:00:00Z",
  owner: "guest" as const, allowedActions: ["pay_advance" as const],
  contact: { nameCiphertext: ct("name", "Demo Bride"), emailCiphertext: ct("email", "bride@example.invalid"), phoneCiphertext: ct("phone", "+8801000000042") },
};
function store(over: Partial<HistoryStore> = {}): HistoryStore {
  return {
    list: vi.fn(async () => ({ items: [], nextCursor: { createdAt: "2027-01-01T00:00:00.000000+00:00", id: U(4) } })),
    detail: vi.fn(async () => detail),
    payment: vi.fn(async () => ({ captureStatus: "none" })),
    cancel: vi.fn(async () => { throw new Error("unused"); }),
    ...over,
  };
}
const guest = { authUserId: null, grantDigest: "d".repeat(64) };

describe("booking detail (API-17)", () => {
  it("masks every contact field and never returns ciphertext", async () => {
    const out = await createHistoryService(store(), keys).detail(U(1), guest);
    expect(out.status).toBe(200);
    const body = out.body as Record<string, unknown>;
    expect(body.contact).toEqual({ name: "D***", email: "b***@example.invalid", phone: "***42" });
    expect(JSON.stringify(body)).not.toMatch(/v1\.1\.|Bride|bride@|1000000042/);
    expect(body.payment).toEqual({ captureStatus: "none" });
  });
  it("still answers when the payment summary is unavailable", async () => {
    const out = await createHistoryService(store({ payment: async () => { throw new Error("pool"); } }), keys).detail(U(1), guest);
    expect((out.body as { payment: unknown }).payment).toBeNull();
  });
  it("maps not found and rejects malformed ids", async () => {
    const svc = createHistoryService(store({ detail: async () => { throw new HistoryDbError("P0002"); } }), keys);
    expect((await svc.detail(U(1), guest)).code).toBe("NOT_FOUND");
    expect((await svc.detail("WB-ABCDEF123456", guest)).code).toBe("NOT_FOUND");  // a reference is never an id
  });
});

describe("booking history (API-16)", () => {
  it("passes validated filters and returns an opaque cursor", async () => {
    const s = store();
    const out = await createHistoryService(s, keys).list(U(5), { status: "confirmed", limit: "5" });
    expect(s.list).toHaveBeenCalledWith(U(5), "confirmed", null, 5);
    const cursor = (out.body as { nextCursor: string }).nextCursor;
    expect(decodeCursor(cursor)).toEqual({ createdAt: "2027-01-01T00:00:00.000000+00:00", id: U(4) });
  });
  it("refuses bad status, limit and cursor", async () => {
    const svc = createHistoryService(store(), keys);
    for (const p of [{ status: "paid" }, { limit: "0" }, { limit: "51" }, { cursor: "x" },
      { cursor: encodeCursor({ createdAt: "yesterday", id: U(4) }) }]) {
      expect((await svc.list(U(5), p)).code).toBe("INVALID_INPUT");
    }
  });
  it("maps a non-customer to forbidden", async () => {
    const svc = createHistoryService(store({ list: async () => { throw new HistoryDbError("42501"); } }), keys);
    expect((await svc.list(U(5), {})).code).toBe("FORBIDDEN");
  });
});

describe("masks", () => {
  it("keep only minimal hints", () => {
    expect(maskEmail("a@b.c")).toBe("a***@b.c");
    expect(maskEmail("broken")).toBe("***");
    expect(maskPhone("12")).toBe("***");
    expect(maskName("  নমুনা")).toBe("ন***");
    expect(maskName("")).toBe("***");
  });
});

describe("booking cancel (API-18)", () => {
  const KEY = "cancel-key-000000001";
  const cancelStore = (over: Partial<HistoryStore> = {}) => store({
    cancel: vi.fn(async (bookingId: string) => ({ bookingId, status: "cancelled" as const, replay: false })), ...over,
  });
  it("cancels with a keyed fingerprint bound to the booking", async () => {
    const s = cancelStore();
    const out = await createHistoryService(s, keys).cancel(U(1), guest, { reason: " Plans changed " }, KEY);
    expect(out).toEqual({ status: 200, body: { bookingId: U(1), status: "cancelled" } });
    const [, , key, fp, reason] = (s.cancel as ReturnType<typeof vi.fn>).mock.calls[0];
    expect([key, reason]).toEqual([KEY, "Plans changed"]);
    expect(fp).toMatch(/^[A-Za-z0-9_-]{20,}$/);
    expect(fp).not.toContain("Plans");
  });
  it("requires reason and key, and refuses extra fields", async () => {
    const svc = createHistoryService(cancelStore(), keys);
    expect((await svc.cancel(U(1), guest, {}, KEY)).code).toBe("INVALID_INPUT");
    expect((await svc.cancel(U(1), guest, { reason: "x" }, null)).code).toBe("INVALID_INPUT");
    expect((await svc.cancel(U(1), guest, { reason: "x", status: "cancelled" }, KEY)).code).toBe("INVALID_INPUT");
    expect((await svc.cancel("nope", guest, { reason: "x" }, KEY)).code).toBe("NOT_FOUND");
  });
  it("maps step-up, state and idempotency errors", async () => {
    for (const [state, code] of [["WB403", "STEP_UP_REQUIRED"], ["WB424", "INVALID_STATE"], ["WB412", "IDEMPOTENCY_CONFLICT"]]) {
      const svc = createHistoryService(cancelStore({ cancel: async () => { throw new HistoryDbError(state); } }), keys);
      expect((await svc.cancel(U(1), guest, { reason: "x" }, KEY)).code).toBe(code);
    }
  });
});
