import type { NextRequest } from "next/server";
import { runBooking } from "@/server/booking";

/** API-64 GET /policies/current (public) */
export async function GET(request: NextRequest) {
  return runBooking(request, "policy");
}
