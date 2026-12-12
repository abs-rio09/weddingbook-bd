import type { NextRequest } from "next/server";
import { runBooking } from "@/server/booking";

/** API-15 POST /bookings (X-WB-Actor-Mode, Idempotency-Key) */
export async function POST(request: NextRequest) {
  return runBooking(request, "create");
}
