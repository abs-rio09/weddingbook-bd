import type { NextRequest } from "next/server";
import { runAdminPayment } from "@/server/payment";

type Ctx = RouteContext<"/api/v1/admin/payments/[attemptId]/recheck">;

/** API-54 POST /admin/payments/{attemptId}/recheck (reason, Idempotency-Key) -> 202 */
export async function POST(request: NextRequest, ctx: Ctx) {
  const { attemptId } = await ctx.params;
  return runAdminPayment(request, (s, user, body, key) => s.adminRecheck(user, attemptId, body, key));
}
