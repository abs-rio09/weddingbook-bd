import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAuthProvider } from "@/server/auth/supabase-provider";
import { getMutateExecutor, getReadExecutor } from "@/server/db";
import { csrfMatches, GuestConfigError, loadGuestKeys, tokenDigest, type GuestKeys } from "@/server/guest/crypto";
import { GUEST_COOKIE } from "@/server/guest/service";
import { createHistoryService, type Outcome, type ReadActor } from "@/server/history/service";
import { sqlHistoryStore } from "@/server/history/store";
import { isTrustedOrigin, trustedOriginFor } from "@/server/security/origin";

const noStore = { "Cache-Control": "no-store" };

function toResponse(outcome: Outcome) {
  const requestId = randomUUID();
  return outcome.code
    ? NextResponse.json({ error: { code: outcome.code, message: outcome.code.replace(/_/g, " ").toLowerCase(), requestId } },
        { status: outcome.status, headers: noStore })
    : NextResponse.json({ data: outcome.body, meta: { requestId } }, { status: outcome.status, headers: noStore });
}

/**
 * X-WB-Actor-Mode is required and never falls back: customer = verified Supabase
 * claims, guest = the guest cookie (plus its session-bound CSRF token on writes).
 */
async function resolveActor(request: NextRequest, keys: GuestKeys, guestAllowed: boolean, write: boolean):
  Promise<{ actor: ReadActor } | { outcome: Outcome }> {
  const mode = request.headers.get("x-wb-actor-mode");
  if (mode === "customer") {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
      return { outcome: { status: 503, code: "SERVICE_UNAVAILABLE" } };
    }
    const claims = await supabaseAuthProvider(await createClient()).getClaims();
    if (!claims) return { outcome: { status: 401, code: "AUTH_REQUIRED" } };
    return { actor: { authUserId: claims.sub, grantDigest: null } };
  }
  if (mode === "guest" && guestAllowed) {
    const token = request.cookies.get(GUEST_COOKIE)?.value;
    if (!token) return { outcome: { status: 401, code: "GUEST_PROOF_REQUIRED" } };
    if (write && !csrfMatches(keys, "guest", tokenDigest(token), request.headers.get("x-csrf-token"))) {
      return { outcome: { status: 403, code: "CSRF_INVALID" } };
    }
    return { actor: { authUserId: null, grantDigest: tokenDigest(token) } };
  }
  return { outcome: { status: 400, code: "INVALID_INPUT" } };
}

/** API-16 (bookingId null, customer only) and API-17 (customer or guest). GET, no CSRF. */
export async function runBookingRead(request: NextRequest, bookingId: string | null) {
  try {
    const read = getReadExecutor();
    const keys = loadGuestKeys(process.env);
    if (!read) return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
    const service = createHistoryService(sqlHistoryStore(read, getMutateExecutor()), keys);
    const who = await resolveActor(request, keys, bookingId !== null, false);
    if ("outcome" in who) return toResponse(who.outcome);
    if (bookingId === null) {
      const params = Object.fromEntries(new URL(request.url).searchParams);
      return toResponse(await service.list(who.actor.authUserId!, params));
    }
    return toResponse(await service.detail(bookingId, who.actor));
  } catch (error) {
    if (error instanceof GuestConfigError) return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
    console.error("booking read failed");
    return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
  }
}

/** API-18: exact Origin, actor mode, guest CSRF + step-up (checked in the DB), Idempotency-Key. */
export async function runBookingCancel(request: NextRequest, bookingId: string) {
  try {
    const origin = trustedOriginFor(request.url);
    const read = getReadExecutor();
    const mutate = getMutateExecutor();
    const keys = loadGuestKeys(process.env);
    if (!origin || !read || !mutate) return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
    if (!isTrustedOrigin(request.headers.get("origin"), origin)) return toResponse({ status: 403, code: "CSRF_INVALID" });
    const who = await resolveActor(request, keys, true, true);
    if ("outcome" in who) return toResponse(who.outcome);
    const text = await request.text();
    let body: unknown;
    try {
      body = text.length <= 4096 && text ? JSON.parse(text) : undefined;
    } catch {
      body = undefined;
    }
    const service = createHistoryService(sqlHistoryStore(read, mutate), keys);
    return toResponse(await service.cancel(bookingId, who.actor, body, request.headers.get("idempotency-key")));
  } catch (error) {
    if (error instanceof GuestConfigError) return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
    console.error("booking cancel failed");
    return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
  }
}
