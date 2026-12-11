import type { NextRequest } from "next/server";
import { getCatalog } from "@/server/catalog";
import { errorResponse, handle } from "@/server/http";

/** API-01 GET /services */
export async function GET(request: NextRequest) {
  const catalog = getCatalog();
  if (!catalog) return errorResponse(503, "SERVICE_UNAVAILABLE", "Service unavailable");
  const q = request.nextUrl.searchParams;
  return handle(() =>
    catalog.listServices({ city: q.get("city") ?? undefined, category: q.get("category") ?? undefined }),
  );
}
