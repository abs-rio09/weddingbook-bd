import { z } from "zod";
import type { Actor } from "@/server/auth/actor";
import type { Outcome } from "@/server/auth/service";

/**
 * Worker calendar use cases (API-30/31/32 own, API-60/61/68 admin). The DB routines
 * re-check the live role, lock worker/date and refuse held/reserved dates; this layer
 * validates input and maps database outcomes to the API error envelope.
 */
export const calendarDay = z.strictObject({
  date: z.iso.date(),
  kind: z.enum(["open", "blocked", "held", "reserved", "past"]),
  allowedActions: z.array(z.enum(["block_date", "unblock_date"])).max(40),
});
export const calendar = z.strictObject({ workerId: z.uuid(), dates: z.array(calendarDay).max(90) });
export type CalendarDay = z.infer<typeof calendarDay>;
export type Calendar = z.infer<typeof calendar>;

export class CalendarDbError extends Error {
  constructor(readonly sqlState: string) {
    super(sqlState);
  }
}

export interface CalendarStore {
  read(authUserId: string, workerId: string | null, from: string, to: string): Promise<Calendar>;
  block(authUserId: string, workerId: string | null, date: string, reason: string | null): Promise<CalendarDay>;
  unblock(authUserId: string, workerId: string | null, date: string, reason: string | null): Promise<void>;
}

const isoDate = z.iso.date();
const range = z.strictObject({ from: isoDate, to: isoDate });
// The slot keeps at most 500 characters of private reason (schema check).
const workerBlock = z.strictObject({ reason: z.string().trim().max(500).optional() });
const adminReason = z.strictObject({ reason: z.string().trim().min(1).max(500) });
const idempotencyKey = z.string().regex(/^[A-Za-z0-9._-]{16,128}$/);

const fail = (status: number, code: string): Outcome => ({ status, code });

function mapDbError(error: unknown): Outcome {
  if (!(error instanceof CalendarDbError)) throw error;
  switch (error.sqlState) {
    case "42501":
      return fail(403, "FORBIDDEN");
    case "P0002":
      return fail(404, "NOT_FOUND");
    case "WB409":
      return fail(409, "DATE_UNAVAILABLE");
    case "WB422":
      return fail(422, "INVALID_STATE");
    case "22023":
      return fail(400, "INVALID_INPUT");
    default:
      throw error;
  }
}

async function run(action: () => Promise<Outcome>): Promise<Outcome> {
  try {
    return await action();
  } catch (error) {
    return mapDbError(error);
  }
}

export type CalendarScope = { actor: Actor; workerId: string | null };

function targetWorker(scope: CalendarScope): string | null | false {
  if (scope.workerId === null) return null;
  return z.uuid().safeParse(scope.workerId).success ? scope.workerId : false;
}

export function createCalendarService(store: CalendarStore) {
  return {
    /** API-30 / API-68: at most 90 days, kinds only. */
    async read(scope: CalendarScope, query: { from: string | null; to: string | null }): Promise<Outcome> {
      const worker = targetWorker(scope);
      if (worker === false) return fail(404, "NOT_FOUND");
      const q = range.safeParse(query);
      if (!q.success) return fail(400, "INVALID_INPUT");
      return run(async () => ({ status: 200, body: await store.read(scope.actor.authUserId, worker, q.data.from, q.data.to) }));
    },

    /** API-31 (Idempotency-Key, optional reason) / API-60 (reason required). Repeat-safe PUT. */
    async block(scope: CalendarScope, date: string, input: unknown, key: string | null): Promise<Outcome> {
      const worker = targetWorker(scope);
      if (worker === false) return fail(404, "NOT_FOUND");
      if (!isoDate.safeParse(date).success) return fail(400, "INVALID_INPUT");
      if (worker === null && !idempotencyKey.safeParse(key).success) return fail(400, "INVALID_INPUT");
      const body = (worker === null ? workerBlock : adminReason).safeParse(input ?? {});
      if (!body.success) return fail(400, "INVALID_INPUT");
      return run(async () => ({
        status: 200,
        body: await store.block(scope.actor.authUserId, worker, date, body.data.reason || null),
      }));
    },

    /** API-32 (own) / API-61 (reason required): 204, also when already open. */
    async unblock(scope: CalendarScope, date: string, input: unknown): Promise<Outcome> {
      const worker = targetWorker(scope);
      if (worker === false) return fail(404, "NOT_FOUND");
      if (!isoDate.safeParse(date).success) return fail(400, "INVALID_INPUT");
      const body = (worker === null ? z.strictObject({}) : adminReason).safeParse(input ?? {});
      if (!body.success) return fail(400, "INVALID_INPUT");
      const reason = "reason" in body.data ? (body.data.reason as string) : null;
      return run(async () => {
        await store.unblock(scope.actor.authUserId, worker, date, reason);
        return { status: 204 };
      });
    },
  };
}
