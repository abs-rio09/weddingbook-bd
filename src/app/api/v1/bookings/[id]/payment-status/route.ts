import type { NextRequest } from "next/server";
import { runBookingPayment } from "@/server/payment";

type Ctx = RouteContext<"/api/v1/bookings/[id]/payment-status">;

/** API-20 GET /bookings/{id}/payment-status (X-WB-Actor-Mode) */
export async function GET(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  return runBookingPayment(request, (s, actor) => s.status(id, actor));
}
