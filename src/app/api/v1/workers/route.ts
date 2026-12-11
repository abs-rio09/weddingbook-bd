import type { NextRequest } from "next/server";
import { getCatalog } from "@/server/catalog";
import { errorResponse, handle } from "@/server/http";

const allowed = new Set(["city", "category", "date", "maxPriceMinor", "sort", "cursor", "limit"]);

/** API-02 GET /workers */
export async function GET(request: NextRequest) {
  const catalog = getCatalog();
  if (!catalog) return errorResponse(503, "SERVICE_UNAVAILABLE", "Service unavailable");
  const params = request.nextUrl.searchParams;
  // Strict inputs: unknown or repeated parameters are rejected.
  for (const key of params.keys()) {
    if (!allowed.has(key) || params.getAll(key).length > 1) {
      return errorResponse(400, "INVALID_INPUT", "Invalid request parameters");
    }
  }
  return handle(() => catalog.listWorkers(Object.fromEntries(params)));
}
