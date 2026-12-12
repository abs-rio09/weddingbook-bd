import type { NextRequest } from "next/server";
import { runAdminPayment } from "@/server/payment";

type Ctx = RouteContext<"/api/v1/admin/reconciliation/[caseId]/resolve">;

/** API-56 POST /admin/reconciliation/{caseId}/resolve (resolutionCode, evidenceId, reason) */
export async function POST(request: NextRequest, ctx: Ctx) {
  const { caseId } = await ctx.params;
  return runAdminPayment(request, (s, user, body, key) => s.adminResolve(user, caseId, body, key));
}
