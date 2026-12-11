import type { NextRequest } from "next/server";
import { runAuth } from "@/server/auth";

/** API-70 POST /auth/invites/accept */
export async function POST(request: NextRequest) {
  return runAuth(request, (auth, body) => auth.acceptInvite(body));
}
