import type { NextRequest } from "next/server";
import { runBookingRead } from "@/server/history";

type Ctx = RouteContext<"/api/v1/bookings/[id]">;

/** API-17 GET /bookings/{id} (X-WB-Actor-Mode: customer or guest booking scope) */
export async function GET(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  return runBookingRead(request, id);
}
