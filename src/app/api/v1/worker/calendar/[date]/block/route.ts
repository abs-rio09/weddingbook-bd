import type { NextRequest } from "next/server";
import { runCalendar } from "@/server/calendar";

type Ctx = RouteContext<"/api/v1/worker/calendar/[date]/block">;

/** API-31 PUT /worker/calendar/{date}/block (Idempotency-Key) */
export async function PUT(request: NextRequest, ctx: Ctx) {
  const { date } = await ctx.params;
  return runCalendar(request, null, (cal, scope, body) =>
    cal.block(scope, date, body, request.headers.get("idempotency-key")));
}

/** API-32 DELETE /worker/calendar/{date}/block */
export async function DELETE(request: NextRequest, ctx: Ctx) {
  const { date } = await ctx.params;
  return runCalendar(request, null, (cal, scope, body) => cal.unblock(scope, date, body));
}
