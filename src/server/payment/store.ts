import type { SqlExecutor } from "@/server/catalog/repository";
import {
  applyResult, PAYMENT_SQLSTATES, PaymentDbError, paymentSummary, refundRecord, startResult, type PaymentStore,
} from "@/server/payment/service";
import { z } from "zod";

async function call(sql: SqlExecutor | null, text: string, values: unknown[]) {
  if (!sql) throw new Error("payment database role is not configured");
  try {
    const { rows } = await sql(text, values);
    return rows[0]?.result;
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code && PAYMENT_SQLSTATES.has(code)) throw new PaymentDbError(code);
    throw error;
  }
}

const due = z.array(z.strictObject({ attemptId: z.uuid(), provider: z.string(), merchantTranId: z.string() }));

/** Routines from migration 20261212000300: user/admin calls via app_mutate, provider work via app_payment. */
export function sqlPaymentStore(mutate: SqlExecutor | null, payment: SqlExecutor | null): PaymentStore {
  return {
    async start(booking, actor, provider, tranId) {
      return startResult.parse(await call(mutate, "select app_api.payment_start($1::uuid, $2::uuid, $3, $4, $5) as result",
        [booking, actor.authUserId, actor.grantDigest, provider, tranId]));
    },
    async sessionSet(attempt, ct, version, expires) {
      await call(payment, "select app_api.payment_session_set($1::uuid, $2, $3::int, $4::timestamptz) as result",
        [attempt, ct, version, expires.toISOString()]);
    },
    async initiationUnknown(attempt, code) {
      await call(payment, "select app_api.payment_initiation_unknown($1::uuid, $2) as result", [attempt, code]);
    },
    async status(booking, actor) {
      return paymentSummary.parse(await call(mutate, "select app_api.payment_status($1::uuid, $2::uuid, $3) as result",
        [booking, actor.authUserId, actor.grantDigest]));
    },
    async apply(provider, source, e) {
      return applyResult.parse(await call(payment,
        "select app_api.payment_apply_evidence($1, $2, $3, $4, $5, $6, $7::bigint, $8, $9::int) as result",
        [provider, e.tranId, source, e.status, e.validationId, e.bankTranId, e.amountMinor?.toString() ?? null, e.currency,
          e.riskLevel]));
    },
    async dueChecks(limit) {
      return due.parse(await call(payment, "select app_api.payment_due_checks($1::int) as result", [limit]));
    },
    async adminRecheck(user, attempt, reason) {
      return call(mutate, "select app_api.payment_admin_recheck($1::uuid, $2::uuid, $3) as result", [user, attempt, reason]);
    },
    async adminRefund(user, attempt, ref, amount, reason) {
      return refundRecord.parse(await call(mutate,
        "select app_api.payment_admin_refund_record($1::uuid, $2::uuid, $3, $4::bigint, $5) as result",
        [user, attempt, ref, amount, reason]));
    },
    async adminResolve(user, caseId, resolution, evidence, reason) {
      return call(mutate, "select app_api.reconciliation_resolve($1::uuid, $2::uuid, $3, $4::uuid, $5) as result",
        [user, caseId, resolution, evidence, reason]);
    },
  };
}
