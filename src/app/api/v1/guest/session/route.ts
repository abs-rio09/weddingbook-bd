import type { NextRequest } from "next/server";
import { runGuest } from "@/server/guest";

/** API-66 GET /guest/session */
export async function GET(request: NextRequest) {
  return runGuest(request, null, (guest, _body, ctx) => guest.session(ctx));
}
