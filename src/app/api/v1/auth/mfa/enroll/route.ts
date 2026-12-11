import type { NextRequest } from "next/server";
import { runAuth } from "@/server/auth";

/** API-72 POST /auth/mfa/enroll */
export async function POST(request: NextRequest) {
  return runAuth(request, (auth, body) => auth.mfaEnroll(body));
}
