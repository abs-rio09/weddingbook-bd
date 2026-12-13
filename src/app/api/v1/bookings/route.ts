import type { NextRequest } from "next/server";
import { runBooking } from "@/server/booking";
import { runBookingRead } from "@/server/history";

/** API-15 POST /bookings (X-WB-Actor-Mode, Idempotency-Key) */
export async function POST(request: NextRequest) {
  return runBooking(request, "create");
}

/** API-16 GET /bookings?status&limit&cursor (X-WB-Actor-Mode: customer) */
export async function GET(request: NextRequest) {
  return runBookingRead(request, null);
}
