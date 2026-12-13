import type { NextRequest } from "next/server";
import { runProfile } from "@/server/profile";

/** API-24 GET /customer/profile */
export async function GET(request: NextRequest) {
  return runProfile(request);
}

/** API-25 PATCH /customer/profile (expectedUpdatedAt, displayName?, phone? | null) */
export async function PATCH(request: NextRequest) {
  return runProfile(request);
}
