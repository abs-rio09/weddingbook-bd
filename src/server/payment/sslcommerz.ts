import { AmbiguousProviderError, type PaymentAdapter, type ValidatedEvidence } from "@/server/payment/adapter";
import { bdtToMinor, minorToBdt } from "@/server/payment/money";

/**
 * SSLCommerz SANDBOX adapter (v4 session, order-validation and transaction-query APIs).
 * The base URL is fixed to the sandbox host: this code can never reach live payments.
 * It is not exercised against the real sandbox in CI; a sandbox smoke run is separately authorized.
 */
export const SSLCOMMERZ_SANDBOX = "https://sandbox.sslcommerz.com";

export type SslcommerzOptions = { storeId: string; storePassword: string; fetch?: typeof fetch; timeoutMs?: number };

type ValidationRecord = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v.length > 0 && v.length <= 255 ? v : null);

/** Maps one provider validation record to evidence; null when it is not conclusive. */
export function toEvidence(r: ValidationRecord): ValidatedEvidence | null {
  const tranId = str(r.tran_id);
  const status = str(r.status);
  if (!tranId || !status) return null;
  if (status === "VALID" || status === "VALIDATED") {
    const amount = str(r.amount);
    const riskLevel = Number(r.risk_level ?? 0);
    return {
      tranId, status: "captured", validationId: str(r.val_id), bankTranId: str(r.bank_tran_id),
      amountMinor: amount ? bdtToMinor(amount) : null, currency: str(r.currency),
      riskLevel: Number.isInteger(riskLevel) && riskLevel >= 0 && riskLevel <= 9 ? riskLevel : 1,
    };
  }
  if (status === "FAILED" || status === "INVALID_TRANSACTION") {
    return { tranId, status: "failed", validationId: str(r.val_id), bankTranId: null, amountMinor: null, currency: null, riskLevel: 0 };
  }
  if (status === "CANCELLED") {
    return { tranId, status: "cancelled", validationId: null, bankTranId: null, amountMinor: null, currency: null, riskLevel: 0 };
  }
  return null;  // PENDING, UNATTEMPTED, EXPIRED... stay unresolved; polling continues
}

export function sslcommerzSandbox(options: SslcommerzOptions): PaymentAdapter {
  const doFetch = options.fetch ?? fetch;
  const timeout = options.timeoutMs ?? 10_000;
  const credentials = { store_id: options.storeId, store_passwd: options.storePassword };

  async function getJson(path: string, params: Record<string, string>): Promise<unknown | null> {
    const url = new URL(path, SSLCOMMERZ_SANDBOX);
    for (const [k, v] of Object.entries({ ...params, ...credentials, format: "json" })) url.searchParams.set(k, v);
    try {
      const res = await doFetch(url, { signal: AbortSignal.timeout(timeout), cache: "no-store" });
      return res.ok ? await res.json() : null;
    } catch {
      return null;  // unavailable now: the attempt stays pending and is polled again
    }
  }

  return {
    provider: "sslcommerz",
    async createSession({ tranId, amountMinor, origin }) {
      // No customer PII is sent: fixed non-personal placeholders satisfy the required fields.
      const form = new URLSearchParams({
        ...credentials, total_amount: minorToBdt(amountMinor), currency: "BDT", tran_id: tranId,
        success_url: `${origin}/api/v1/payments/sslcommerz/return/success`,
        fail_url: `${origin}/api/v1/payments/sslcommerz/return/fail`,
        cancel_url: `${origin}/api/v1/payments/sslcommerz/return/cancel`,
        ipn_url: `${origin}/api/v1/payments/sslcommerz/ipn`,
        product_name: "Wedding service advance", product_category: "service", product_profile: "non-physical-goods",
        shipping_method: "NO", cus_name: "WeddingBook customer", cus_email: "customer@example.invalid",
        cus_add1: "Dhaka", cus_city: "Dhaka", cus_country: "Bangladesh", cus_phone: "00000000000",
      });
      let body: { status?: unknown; GatewayPageURL?: unknown };
      try {
        const res = await doFetch(new URL("/gwprocess/v4/api.php", SSLCOMMERZ_SANDBOX), {
          method: "POST", body: form, signal: AbortSignal.timeout(timeout), cache: "no-store",
        });
        body = (await res.json()) as typeof body;
      } catch {
        throw new AmbiguousProviderError("session outcome unknown");
      }
      const url = str(body.GatewayPageURL);
      if (body.status !== "SUCCESS" || !url || new URL(url).protocol !== "https:") {
        throw new AmbiguousProviderError("session not created");
      }
      return { url, expiresAt: new Date(Date.now() + 15 * 60_000) };
    },
    async validate(validationId) {
      const r = await getJson("/validator/api/validationserverAPI.php", { val_id: validationId, v: "1" });
      return r && typeof r === "object" ? toEvidence(r as ValidationRecord) : null;
    },
    async query(tranId) {
      const r = (await getJson("/validator/api/merchantTransIDvalidationAPI.php", { tran_id: tranId })) as
        { element?: unknown } | null;
      const elements = Array.isArray(r?.element) ? (r.element as ValidationRecord[]) : [];
      // Prefer a capture; then a conclusive failure. Several captures are all applied by polling via validate.
      const evidence = elements.map(toEvidence).filter((e): e is ValidatedEvidence => e !== null && e.tranId === tranId);
      return evidence.find((e) => e.status === "captured") ?? evidence[0] ?? null;
    },
  };
}
