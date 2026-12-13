import type { SqlExecutor } from "@/server/catalog/repository";
import { cancelResult, detailResult, HISTORY_SQLSTATES, HistoryDbError, listResult, type HistoryStore } from "@/server/history/service";
import { sqlPaymentStore } from "@/server/payment/store";

async function call(sql: SqlExecutor, text: string, values: unknown[]) {
  try {
    const { rows } = await sql(text, values);
    return rows[0]?.result;
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code && HISTORY_SQLSTATES.has(code)) throw new HistoryDbError(code);
    throw error;
  }
}

/** Routines from migration 20261213000100 (app_read); payment summary via API-20 (app_mutate). */
export function sqlHistoryStore(read: SqlExecutor, mutate: SqlExecutor | null): HistoryStore {
  return {
    async list(authUserId, status, after, limit) {
      return listResult.parse(await call(read,
        "select app_api.booking_list($1::uuid, $2, $3::timestamptz, $4::uuid, $5::int) as result",
        [authUserId, status, after?.createdAt ?? null, after?.id ?? null, limit]));
    },
    async detail(bookingId, actor) {
      return detailResult.parse(await call(read, "select app_api.booking_detail($1::uuid, $2::uuid, $3) as result",
        [bookingId, actor.authUserId, actor.grantDigest]));
    },
    async cancel(bookingId, actor, key, fingerprint, reason) {
      if (!mutate) throw new Error("mutate role is not configured");
      return cancelResult.parse(await call(mutate,
        "select app_api.booking_cancel($1::uuid, $2::uuid, $3, $4, $5, $6) as result",
        [bookingId, actor.authUserId, actor.grantDigest, key, fingerprint, reason]));
    },
    async payment(bookingId, actor) {
      if (!mutate) return null;
      return sqlPaymentStore(mutate, null).status(bookingId, actor);
    },
  };
}
