import type { NextRequest } from "next/server";
import { runAuth } from "@/server/auth";

/** API-07 POST /auth/login */
export async function POST(request: NextRequest) {
  return runAuth(request, (auth, body) => auth.login(body));
}
