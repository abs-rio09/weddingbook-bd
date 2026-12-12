import type { SqlExecutor } from "@/server/catalog/repository";
import { calendar, calendarDay, CalendarDbError, type CalendarStore } from "@/server/calendar/service";

const KNOWN = new Set(["42501", "P0002", "WB409", "WB422", "22023"]);

async function call(sql: SqlExecutor, text: string, values: unknown[]) {
  try {
    const { rows } = await sql(text, values);
    return rows[0]?.result;
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code && KNOWN.has(code)) throw new CalendarDbError(code);
    throw error;
  }
}

/** Routines from migration 20261212000100: read via app_read, writes via app_mutate. */
export function sqlCalendarStore(read: SqlExecutor, mutate: SqlExecutor): CalendarStore {
  return {
    async read(user, worker, from, to) {
      return calendar.parse(await call(read, "select app_api.calendar_read($1::uuid, $2::uuid, $3::date, $4::date) as result",
        [user, worker, from, to]));
    },
    async block(user, worker, date, reason) {
      return calendarDay.parse(await call(mutate, "select app_api.calendar_block($1::uuid, $2::uuid, $3::date, $4) as result",
        [user, worker, date, reason]));
    },
    async unblock(user, worker, date, reason) {
      await call(mutate, "select app_api.calendar_unblock($1::uuid, $2::uuid, $3::date, $4) as result", [user, worker, date, reason]);
    },
  };
}
