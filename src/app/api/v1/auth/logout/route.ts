import type { NextRequest } from "next/server";
import { runAuth } from "@/server/auth";

/** API-08 POST /auth/logout */
export async function POST(request: NextRequest) {
  return runAuth(request, (auth) => auth.logout());
}
