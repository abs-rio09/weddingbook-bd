import type { NextRequest } from "next/server";
import { runGuest } from "@/server/guest";

/** API-13 POST /guest/logout (guest-session CSRF) */
export async function POST(request: NextRequest) {
  return runGuest(request, "guest", (guest, _body, ctx) => guest.logout(ctx));
}
