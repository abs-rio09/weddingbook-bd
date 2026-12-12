import type { NextRequest } from "next/server";
import { runBooking } from "@/server/booking";

/** API-14 POST /checkout/quote (advisory; pre-session CSRF) */
export async function POST(request: NextRequest) {
  return runBooking(request, "quote");
}
