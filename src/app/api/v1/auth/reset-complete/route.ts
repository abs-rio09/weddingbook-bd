import type { NextRequest } from "next/server";
import { runAuth } from "@/server/auth";

/** API-10 POST /auth/reset-complete */
export async function POST(request: NextRequest) {
  return runAuth(request, (auth, body) => auth.resetComplete(body));
}
