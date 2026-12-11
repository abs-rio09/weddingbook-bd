import type { NextRequest } from "next/server";
import { runAuth } from "@/server/auth";

/** API-74 POST /auth/mfa/verify */
export async function POST(request: NextRequest) {
  return runAuth(request, (auth, body) => auth.mfaVerify(body));
}
