import type { NextRequest } from "next/server";
import { runAuth } from "@/server/auth";

/** API-73 POST /auth/mfa/challenge */
export async function POST(request: NextRequest) {
  return runAuth(request, (auth, body) => auth.mfaChallenge(body));
}
