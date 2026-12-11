import type { NextRequest } from "next/server";
import { runAuth } from "@/server/auth";

/** API-71 GET /auth/mfa */
export async function GET(request: NextRequest) {
  return runAuth(request, (auth) => auth.mfaStatus());
}
