import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { PaymentAdapter, ValidatedEvidence } from "@/server/payment/adapter";
import { bdtToMinor, minorToBdt } from "@/server/payment/money";

/**
 * Local fake gateway (WB_PAYMENT_MODE=fake only). It keeps its own ledger in
 * .fake-gateway/ (gitignored) and signs validation ids with WB_FAKE_GATEWAY_KEY,
 * so the app can validate evidence independently of the untrusted IPN/return form,
 * exactly like a real provider validation API. No network, no real money.
 */
type LedgerEntry = {
  tranId: string; amount: string; currency: "BDT"; state: "open" | "paid" | "failed" | "cancelled";
  validationId?: string; bankTranId?: string; risk?: number;
};

export type FakeOptions = { key: Buffer; dir?: string };

export function fakeGateway(options: FakeOptions) {
  const dir = options.dir ?? join(process.cwd(), ".fake-gateway");
  const file = join(dir, "ledger.json");

  function load(): Record<string, LedgerEntry> {
    try {
      return JSON.parse(readFileSync(file, "utf8")) as Record<string, LedgerEntry>;
    } catch {
      return {};
    }
  }
  function save(ledger: Record<string, LedgerEntry>) {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    writeFileSync(file, JSON.stringify(ledger, null, 2), { mode: 0o600 });
  }
  const sign = (payload: string) => createHmac("sha256", options.key).update(payload).digest("base64url");

  function evidence(entry: LedgerEntry): ValidatedEvidence | null {
    if (entry.state === "open") return null;
    return {
      tranId: entry.tranId,
      status: entry.state === "paid" ? "captured" : entry.state,
      validationId: entry.validationId ?? null,
      bankTranId: entry.bankTranId ?? null,
      amountMinor: entry.state === "paid" ? bdtToMinor(entry.amount) : null,
      currency: entry.state === "paid" ? entry.currency : null,
      riskLevel: entry.risk ?? 0,
    };
  }

  const adapter: PaymentAdapter = {
    provider: "fake",
    async createSession({ tranId, amountMinor, origin }) {
      const ledger = load();
      ledger[tranId] ??= { tranId, amount: minorToBdt(amountMinor), currency: "BDT", state: "open" };
      save(ledger);
      return { url: `${origin}/api/v1/payments/fake/checkout/${tranId}`, expiresAt: new Date(Date.now() + 15 * 60_000) };
    },
    async validate(validationId) {
      const [payload, sig] = validationId.split(".");
      if (!payload || !sig) return null;
      const expected = Buffer.from(sign(payload));
      if (expected.length !== Buffer.from(sig).length || !timingSafeEqual(expected, Buffer.from(sig))) return null;
      const tranId = Buffer.from(payload, "base64url").toString("utf8");
      const entry = load()[tranId];
      return entry && entry.validationId === validationId ? evidence(entry) : null;
    },
    async query(tranId) {
      const entry = load()[tranId];
      return entry ? evidence(entry) : null;
    },
  };

  return {
    adapter,
    entry: (tranId: string) => load()[tranId] ?? null,
    /**
     * Simulates the shopper finishing on the hosted page. Optional overrides let local
     * tests produce wrong amounts or risky captures. Returns the provider form fields.
     */
    pay(tranId: string, outcome: "success" | "fail" | "cancel", overrides: { amount?: string; risk?: number } = {}) {
      const ledger = load();
      const entry = ledger[tranId];
      if (!entry || entry.state !== "open") return null;
      if (overrides.amount) entry.amount = overrides.amount;
      entry.state = outcome === "success" ? "paid" : outcome === "fail" ? "failed" : "cancelled";
      entry.risk = overrides.risk ?? 0;
      const payload = Buffer.from(tranId).toString("base64url");
      entry.validationId = `${payload}.${sign(payload)}`;
      entry.bankTranId = outcome === "success" ? `FAKEBANK${randomBytes(6).toString("hex").toUpperCase()}` : undefined;
      save(ledger);
      return {
        tran_id: tranId, val_id: entry.validationId, amount: entry.amount, currency: entry.currency,
        status: outcome === "success" ? "VALID" : outcome === "fail" ? "FAILED" : "CANCELLED",
      };
    },
  };
}
