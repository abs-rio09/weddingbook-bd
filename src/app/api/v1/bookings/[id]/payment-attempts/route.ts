import type { NextRequest } from "next/server";
import { runBookingPayment } from "@/server/payment";

type Ctx = RouteContext<"/api/v1/bookings/[id]/payment-attempts">;

/** API-19 POST /bookings/{id}/payment-attempts (X-WB-Actor-Mode, Idempotency-Key) */
export async function POST(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  return runBookingPayment(request, (s, actor) => s.start(id, actor, request.headers.get("idempotency-key")));
}
