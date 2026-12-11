import { getCatalog } from "@/server/catalog";
import { errorResponse, handle } from "@/server/http";

/** API-03 GET /workers/{slug} */
export async function GET(_request: Request, ctx: RouteContext<"/api/v1/workers/[worker]">) {
  const catalog = getCatalog();
  if (!catalog) return errorResponse(503, "SERVICE_UNAVAILABLE", "Service unavailable");
  const { worker } = await ctx.params;
  return handle(() => catalog.getWorker(worker));
}
