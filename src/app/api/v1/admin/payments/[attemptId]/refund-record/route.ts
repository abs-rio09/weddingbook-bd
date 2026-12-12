import type { NextRequest } from "next/server";
import { runAdminPayment } from "@/server/payment";

type Ctx = RouteContext<"/api/v1/admin/payments/[attemptId]/refund-record">;

/** API-55 POST /admin/payments/{attemptId}/refund-record (request only; sandbox; never verified by hand) */
export async function POST(request: NextRequest, ctx: Ctx) {
  const { attemptId } = await ctx.params;
  return runAdminPayment(request, (s, user, body, key) => s.adminRefund(user, attemptId, body, key));
}
