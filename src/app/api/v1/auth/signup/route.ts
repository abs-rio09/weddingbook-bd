import type { NextRequest } from "next/server";
import { runAuth } from "@/server/auth";

/** API-06 POST /auth/signup */
export async function POST(request: NextRequest) {
  return runAuth(request, (auth, body) => auth.signup(body));
}
