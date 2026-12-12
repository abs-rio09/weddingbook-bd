import type { NextRequest } from "next/server";
import { runCalendar } from "@/server/calendar";

/** API-30 GET /worker/calendar?from&to (own, worker) */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  return runCalendar(request, null, (cal, scope) => cal.read(scope, { from: q.get("from"), to: q.get("to") }));
}
