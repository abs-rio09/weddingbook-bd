import type { NextRequest } from "next/server";
import { runGuest } from "@/server/guest";

/** API-12 POST /guest/challenges/{id}/verify (pre-session CSRF) */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/v1/guest/challenges/[id]/verify">) {
  const { id } = await ctx.params;
  return runGuest(request, "pre", (guest, body, c) => guest.verify(id, body, c));
}
