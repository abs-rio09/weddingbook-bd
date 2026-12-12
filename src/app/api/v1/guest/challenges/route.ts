import type { NextRequest } from "next/server";
import { runGuest } from "@/server/guest";

/** API-11 POST /guest/challenges (pre-session CSRF) */
export async function POST(request: NextRequest) {
  return runGuest(request, "pre", (guest, body, ctx) => guest.start(body, ctx));
}
