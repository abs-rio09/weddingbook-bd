import type { NextRequest } from "next/server";
import { runCalendar } from "@/server/calendar";

/** API-68 GET /admin/workers/{id}/calendar?from&to (admin, AAL2) */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/v1/admin/workers/[id]/calendar">) {
  const { id } = await ctx.params;
  const q = request.nextUrl.searchParams;
  return runCalendar(request, id, (cal, scope) => cal.read(scope, { from: q.get("from"), to: q.get("to") }));
}
