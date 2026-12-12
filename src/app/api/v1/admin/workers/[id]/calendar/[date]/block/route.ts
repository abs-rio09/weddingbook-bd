import type { NextRequest } from "next/server";
import { runCalendar } from "@/server/calendar";

type Ctx = RouteContext<"/api/v1/admin/workers/[id]/calendar/[date]/block">;

/** API-60 PUT /admin/workers/{id}/calendar/{date}/block (reason required) */
export async function PUT(request: NextRequest, ctx: Ctx) {
  const { id, date } = await ctx.params;
  return runCalendar(request, id, (cal, scope, body) => cal.block(scope, date, body, null));
}

/** API-61 DELETE /admin/workers/{id}/calendar/{date}/block (reason required) */
export async function DELETE(request: NextRequest, ctx: Ctx) {
  const { id, date } = await ctx.params;
  return runCalendar(request, id, (cal, scope, body) => cal.unblock(scope, date, body));
}
