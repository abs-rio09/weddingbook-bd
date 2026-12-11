import type { NextRequest } from "next/server";
import { getCatalog } from "@/server/catalog";
import { errorResponse, handle } from "@/server/http";

/** API-63 GET /workers/{id}/reviews */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/v1/workers/[worker]/reviews">) {
  const catalog = getCatalog();
  if (!catalog) return errorResponse(503, "SERVICE_UNAVAILABLE", "Service unavailable");
  const { worker } = await ctx.params;
  const q = request.nextUrl.searchParams;
  return handle(() =>
    catalog.listReviews(worker, q.get("cursor") ?? undefined, Number(q.get("limit") ?? 20)),
  );
}
