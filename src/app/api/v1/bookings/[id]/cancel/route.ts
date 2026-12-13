import type { NextRequest } from "next/server";
import { runBookingCancel } from "@/server/history";

type Ctx = RouteContext<"/api/v1/bookings/[id]/cancel">;

/** API-18 POST /bookings/{id}/cancel (reason, Idempotency-Key; guests need a fresh step-up) */
export async function POST(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  return runBookingCancel(request, id);
}
