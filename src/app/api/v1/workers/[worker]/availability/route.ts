import type { NextRequest } from "next/server";
import { getCatalog } from "@/server/catalog";
import { errorResponse, handle } from "@/server/http";

/** API-04 GET /workers/{id}/availability?from&to (advisory) */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/v1/workers/[worker]/availability">) {
  const catalog = getCatalog();
  if (!catalog) return errorResponse(503, "SERVICE_UNAVAILABLE", "Service unavailable");
  const { worker } = await ctx.params;
  const q = request.nextUrl.searchParams;
  return handle(() => catalog.getAvailability(worker, q.get("from") ?? "", q.get("to") ?? ""));
}
