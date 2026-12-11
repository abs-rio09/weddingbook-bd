import type { NextRequest } from "next/server";
import { runAuth } from "@/server/auth";

/** API-09 POST /auth/reset-request */
export async function POST(request: NextRequest) {
  return runAuth(request, (auth, body) => auth.resetRequest(body));
}
