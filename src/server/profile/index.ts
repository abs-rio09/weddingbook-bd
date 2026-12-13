import "server-only";
import type { NextRequest } from "next/server";
import { runAuth } from "@/server/auth";
import { getMutateExecutor, getReadExecutor } from "@/server/db";
import { createProfileService } from "@/server/profile/service";
import { sqlProfileStore } from "@/server/profile/store";

/** API-24/25: auth wrapper (exact Origin on PATCH, bounded JSON), live customer role. */
export function runProfile(request: NextRequest) {
  return runAuth(request, async (auth, body) => {
    const decision = await auth.require(["customer"]);
    if (!decision.ok) return { status: decision.code === "AUTH_REQUIRED" ? 401 : 403, code: decision.code };
    const read = getReadExecutor();
    if (!read) return { status: 503, code: "SERVICE_UNAVAILABLE" };
    const service = createProfileService(sqlProfileStore(read, getMutateExecutor()));
    return request.method === "GET"
      ? service.get(decision.actor.authUserId)
      : service.update(decision.actor.authUserId, body);
  });
}
