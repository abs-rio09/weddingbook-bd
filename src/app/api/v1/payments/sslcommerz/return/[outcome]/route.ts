import type { NextRequest } from "next/server";
import { runReturn } from "@/server/payment";

type Ctx = RouteContext<"/api/v1/payments/sslcommerz/return/[outcome]">;

/** API-22 POST /payments/sslcommerz/return/{outcome} -> 303 /booking/result (outcome untrusted) */
export async function POST(request: NextRequest, ctx: Ctx) {
  const { outcome } = await ctx.params;
  return runReturn(request, outcome);
}
