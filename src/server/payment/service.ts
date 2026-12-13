import { randomBytes } from "node:crypto";
import { z } from "zod";
import { open, seal, tokenDigest, type GuestKeys } from "@/server/guest/crypto";
import { AmbiguousProviderError, type PaymentAdapter, type ValidatedEvidence } from "@/server/payment/adapter";

/**
 * Payment use cases. The provider is only called outside DB transactions; every
 * state change comes from independently validated evidence (never the inbound form).
 */
const minor = z.string().regex(/^(0|[1-9][0-9]{0,18})$/);
export const startResult = z.strictObject({
  attemptId: z.uuid(), status: z.enum(["initiated", "pending", "validated", "failed", "expired"]), created: z.boolean(),
  merchantTranId: z.string(), expectedMinor: minor.optional(), sessionCiphertext: z.string().nullable(),
});
export const paymentSummary = z.strictObject({
  captureStatus: z.enum(["none", "initiated", "pending", "validated", "failed", "expired"]),
  allocationStatus: z.enum(["none", "allocated"]),
  refundStatus: z.enum(["none", "requested", "partial", "refunded", "failed"]),
  reviewRequired: z.boolean(), verifiedAdvanceMinor: minor, outstandingMinor: minor,
  allowedActions: z.array(z.enum(["pay_advance", "retry_payment", "check_status"])),
  attempts: z.array(z.strictObject({
    id: z.uuid(), status: z.enum(["initiated", "pending", "validated", "failed", "expired"]),
    createdAt: z.string(), verifiedAt: z.string().nullable(),
  })).max(50),
});
export const applyResult = z.object({ outcome: z.string(), eventId: z.uuid().nullish(), bookingId: z.uuid().nullish() });
export const refundRecord = z.strictObject({
  id: z.uuid(), status: z.enum(["requested", "verified", "failed"]), requestedMinor: minor, verifiedMinor: minor.nullable(),
});

export class PaymentDbError extends Error {
  constructor(readonly sqlState: string) {
    super(sqlState);
  }
}

export type PaymentActor = { authUserId: string | null; grantDigest: string | null };

export interface PaymentStore {
  start(bookingId: string, actor: PaymentActor, provider: string, tranId: string): Promise<z.infer<typeof startResult>>;
  sessionSet(attemptId: string, ciphertext: string, keyVersion: number, expiresAt: Date): Promise<void>;
  initiationUnknown(attemptId: string, code: string): Promise<void>;
  status(bookingId: string, actor: PaymentActor): Promise<z.infer<typeof paymentSummary>>;
  apply(provider: string, source: "ipn" | "return" | "poll", e: Evidence): Promise<z.infer<typeof applyResult>>;
  dueChecks(limit: number): Promise<{ attemptId: string; provider: string; merchantTranId: string }[]>;
  adminRecheck(authUserId: string, attemptId: string, reason: string): Promise<unknown>;
  adminRefund(authUserId: string, attemptId: string, providerRef: string, amountMinor: string, reason: string): Promise<z.infer<typeof refundRecord>>;
  adminResolve(authUserId: string, caseId: string, resolution: string, evidenceId: string, reason: string): Promise<unknown>;
}

export type Evidence = {
  tranId: string; status: "captured" | "failed" | "cancelled" | "unavailable"; validationId: string | null;
  bankTranId: string | null; amountMinor: bigint | null; currency: string | null; riskLevel: number | null;
};

export type Outcome = { status: number; body?: unknown; code?: string };
const fail = (status: number, code: string): Outcome => ({ status, code });

const ERRORS: Record<string, Outcome> = {
  P0002: fail(404, "NOT_FOUND"),
  "42501": fail(403, "FORBIDDEN"),
  WB424: fail(409, "INVALID_STATE"),
  "22023": fail(400, "INVALID_INPUT"),
};
export const PAYMENT_SQLSTATES = new Set(Object.keys(ERRORS));

async function run(action: () => Promise<Outcome>): Promise<Outcome> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof PaymentDbError && ERRORS[error.sqlState]) return ERRORS[error.sqlState];
    throw error;
  }
}

const uuid = z.uuid();
const idempotencyKey = z.string().regex(/^[A-Za-z0-9._-]{16,128}$/);
const reasonBody = z.strictObject({ reason: z.string().trim().min(1).max(1000) });
const refundBody = z.strictObject({
  providerReference: z.string().trim().min(1).max(128), amountMinor: minor, reason: z.string().trim().min(1).max(1000),
});
const resolveBody = z.strictObject({
  resolutionCode: z.enum(["verified_no_funds", "verified_sandbox_refund", "duplicate_evidence", "operational_followup_complete"]),
  evidenceId: z.uuid(), reason: z.string().trim().min(1).max(1000),
});

/** Bounded provider form (API-21/22): known fields only, never trusted as proof. */
export const providerForm = z.object({
  tran_id: z.string().min(1).max(30), val_id: z.string().min(1).max(150).optional(),
  status: z.string().max(32).optional(), amount: z.string().max(50).optional(), currency: z.string().max(10).optional(),
});

/** 20 random alphanumerics (< 30 characters, no contact data). */
export const newTranId = () => randomBytes(15).toString("base64url").replace(/[^A-Za-z0-9]/g, "").padEnd(20, "0").slice(0, 20);

function fromValidated(v: ValidatedEvidence): Evidence {
  return { ...v, riskLevel: v.riskLevel };
}

export function createPaymentService(store: PaymentStore, adapter: PaymentAdapter, keys: GuestKeys, origin: string) {
  const sessionContext = "payment-session";

  async function applyValidated(source: "ipn" | "return" | "poll", tranId: string, validationId: string | null) {
    let v: ValidatedEvidence | null = null;
    if (validationId) v = await adapter.validate(validationId);
    if (!v) v = await adapter.query(tranId);
    // A capture without validation id, amount or currency is not conclusive evidence.
    if (v && v.status === "captured" && (!v.validationId || v.amountMinor === null || !v.currency)) v = null;
    if (!v) {
      return store.apply(adapter.provider, source, {
        tranId, status: "unavailable", validationId: null, bankTranId: null, amountMinor: null, currency: null, riskLevel: null,
      });
    }
    if (v.tranId !== tranId) return { outcome: "transaction_mismatch" };  // never apply to another transaction
    return store.apply(adapter.provider, source, fromValidated(v));
  }

  return {
    /** API-19: one unresolved attempt per booking; the provider is called after commit. */
    async start(bookingId: string, actor: PaymentActor, key: string | null): Promise<Outcome> {
      if (!uuid.safeParse(bookingId).success) return fail(404, "NOT_FOUND");
      if (!idempotencyKey.safeParse(key).success) return fail(400, "INVALID_INPUT");
      return run(async () => {
        const a = await store.start(bookingId, actor, adapter.provider, newTranId());
        if (!a.created) {
          const url = a.sessionCiphertext ? open(keys, sessionContext, a.sessionCiphertext) : undefined;
          return { status: url ? 200 : 202, body: { attemptId: a.attemptId, status: a.status, ...(url ? { hostedCheckoutUrl: url } : {}) } };
        }
        try {
          const session = await adapter.createSession({ tranId: a.merchantTranId, amountMinor: BigInt(a.expectedMinor!), origin });
          const sealed = seal(keys, sessionContext, session.url);
          await store.sessionSet(a.attemptId, sealed.ciphertext, sealed.keyVersion, session.expiresAt);
          return { status: 200, body: { attemptId: a.attemptId, status: "pending", hostedCheckoutUrl: session.url } };
        } catch (error) {
          if (!(error instanceof AmbiguousProviderError)) throw error;
          await store.initiationUnknown(a.attemptId, "session_ambiguous");
          return { status: 202, body: { attemptId: a.attemptId, status: "initiated" } };
        }
      });
    },

    /** API-20 */
    async status(bookingId: string, actor: PaymentActor): Promise<Outcome> {
      if (!uuid.safeParse(bookingId).success) return fail(404, "NOT_FOUND");
      return run(async () => ({ status: 200, body: await store.status(bookingId, actor) }));
    },

    /** API-21 / API-22: the form is only a trigger; validate independently, then apply. */
    async providerPost(source: "ipn" | "return", form: Record<string, string>): Promise<{ ok: boolean; outcome?: string }> {
      const f = providerForm.safeParse(form);
      if (!f.success) return { ok: false };
      const r = await applyValidated(source, f.data.tran_id, f.data.val_id ?? null);
      return { ok: true, outcome: r.outcome };
    },

    /** Polling job: due attempts are re-queried by transaction id. */
    async pollOnce(limit = 20) {
      const due = await store.dueChecks(limit);
      const outcomes: string[] = [];
      for (const d of due) {
        if (d.provider !== adapter.provider) continue;
        try {
          outcomes.push((await applyValidated("poll", d.merchantTranId, null)).outcome);
        } catch {
          outcomes.push("error");  // one bad attempt never blocks the others; it stays leased and is retried later
        }
      }
      return outcomes;
    },

    /** API-54 / 55 / 56 (admin with AAL2 checked by the caller; role re-checked in the DB). */
    async adminRecheck(authUserId: string, attemptId: string, input: unknown, key: string | null): Promise<Outcome> {
      if (!uuid.safeParse(attemptId).success) return fail(404, "NOT_FOUND");
      if (!idempotencyKey.safeParse(key).success) return fail(400, "INVALID_INPUT");
      const b = reasonBody.safeParse(input);
      if (!b.success) return fail(400, "INVALID_INPUT");
      return run(async () => ({ status: 202, body: await store.adminRecheck(authUserId, attemptId, b.data.reason) }));
    },
    async adminRefund(authUserId: string, attemptId: string, input: unknown, key: string | null): Promise<Outcome> {
      if (!uuid.safeParse(attemptId).success) return fail(404, "NOT_FOUND");
      if (!idempotencyKey.safeParse(key).success) return fail(400, "INVALID_INPUT");
      const b = refundBody.safeParse(input);
      if (!b.success || b.data.amountMinor === "0") return fail(400, "INVALID_INPUT");
      return run(async () => ({
        status: 200, body: await store.adminRefund(authUserId, attemptId, b.data.providerReference, b.data.amountMinor, b.data.reason),
      }));
    },
    async adminResolve(authUserId: string, caseId: string, input: unknown, key: string | null): Promise<Outcome> {
      if (!uuid.safeParse(caseId).success) return fail(404, "NOT_FOUND");
      if (!idempotencyKey.safeParse(key).success) return fail(400, "INVALID_INPUT");
      const b = resolveBody.safeParse(input);
      if (!b.success) return fail(400, "INVALID_INPUT");
      return run(async () => ({
        status: 200, body: await store.adminResolve(authUserId, caseId, b.data.resolutionCode, b.data.evidenceId, b.data.reason),
      }));
    },
  };
}

export type PaymentService = ReturnType<typeof createPaymentService>;
export const actorFor = (mode: "customer" | "guest", id: string): PaymentActor =>
  mode === "customer" ? { authUserId: id, grantDigest: null } : { authUserId: null, grantDigest: tokenDigest(id) };
