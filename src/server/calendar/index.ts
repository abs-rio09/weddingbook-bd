import "server-only";
import type { NextRequest } from "next/server";
import { runAuth } from "@/server/auth";
import type { Outcome } from "@/server/auth/service";
import { getMutateExecutor, getReadExecutor } from "@/server/db";
import { createCalendarService, type CalendarScope } from "@/server/calendar/service";
import { sqlCalendarStore } from "@/server/calendar/store";

type CalendarService = ReturnType<typeof createCalendarService>;

/**
 * Calendar routes reuse the auth wrapper (exact Origin on writes, bounded JSON, 503),
 * then require the live role: worker for own calendar, admin (AAL2) for a worker's.
 */
export function runCalendar(
  request: NextRequest,
  workerId: string | null,
  action: (calendar: CalendarService, scope: CalendarScope, body: unknown) => Promise<Outcome>,
) {
  return runAuth(request, async (auth, body) => {
    const decision = await auth.require(workerId === null ? ["worker"] : ["admin"]);
    if (!decision.ok) return { status: decision.code === "AUTH_REQUIRED" ? 401 : 403, code: decision.code };
    const read = getReadExecutor();
    const mutate = getMutateExecutor();
    if (!read || !mutate) return { status: 503, code: "SERVICE_UNAVAILABLE" };
    return action(createCalendarService(sqlCalendarStore(read, mutate)), { actor: decision.actor, workerId }, body);
  });
}
