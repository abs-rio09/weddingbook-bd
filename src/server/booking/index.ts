import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAuthProvider } from "@/server/auth/supabase-provider";
import { createBookingService, type Actor, type Outcome } from "@/server/booking/service";
import { sqlBookingStore } from "@/server/booking/store";
import { getMutateExecutor, getReadExecutor } from "@/server/db";
import { csrfMatches, GuestConfigError, loadGuestKeys, tokenDigest, type GuestKeys } from "@/server/guest/crypto";
import { GUEST_COOKIE, PRE_COOKIE } from "@/server/guest/service";
import { isTrustedOrigin, trustedOriginFor } from "@/server/security/origin";

const noStore = { "Cache-Control": "no-store" };

function toResponse(outcome: Outcome) {
  const requestId = randomUUID();
  return outcome.code
    ? NextResponse.json({ error: { code: outcome.code, message: outcome.code.replace(/_/g, " ").toLowerCase(), requestId } },
        { status: outcome.status, headers: noStore })
    : NextResponse.json({ data: outcome.body, meta: { requestId } }, { status: outcome.status, headers: noStore });
}

function keysOrNull(): GuestKeys | null {
  try {
    return loadGuestKeys(process.env);
  } catch (error) {
    if (error instanceof GuestConfigError) return null;
    throw error;
  }
}

async function readJson(request: NextRequest): Promise<{ ok: true; body: unknown } | { ok: false }> {
  const text = await request.text();
  if (text.length > 8192) return { ok: false };
  try {
    return { ok: true, body: text ? JSON.parse(text) : {} };
  } catch {
    return { ok: false };
  }
}

type Kind = "policy" | "quote" | "create";

/**
 * Checkout routes. Writes need the exact Origin; the quote and guest bookings also
 * need the session-bound X-CSRF-Token (pre-session for quote, guest session for
 * guest bookings). API-15 needs X-WB-Actor-Mode and never falls back to the other actor.
 */
export async function runBooking(request: NextRequest, kind: Kind) {
  const origin = trustedOriginFor(request.url);
  const keys = keysOrNull();
  const read = getReadExecutor();
  if (!origin || !keys || !read) return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
  try {
    const service = createBookingService(sqlBookingStore(read, getMutateExecutor()), keys);
    if (kind === "policy") return toResponse(await service.policy());

    if (!isTrustedOrigin(request.headers.get("origin"), origin)) return toResponse({ status: 403, code: "CSRF_INVALID" });
    const csrf = request.headers.get("x-csrf-token");
    if (kind === "quote") {
      const pre = request.cookies.get(PRE_COOKIE)?.value;
      if (!pre || !csrfMatches(keys, "pre", tokenDigest(pre), csrf)) return toResponse({ status: 403, code: "CSRF_INVALID" });
      const json = await readJson(request);
      return toResponse(json.ok ? await service.quote(json.body) : { status: 400, code: "INVALID_INPUT" });
    }

    if (!getMutateExecutor()) return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
    const mode = request.headers.get("x-wb-actor-mode");
    let actor: Actor;
    if (mode === "guest") {
      const token = request.cookies.get(GUEST_COOKIE)?.value;
      if (!token) return toResponse({ status: 401, code: "GUEST_PROOF_REQUIRED" });
      if (!csrfMatches(keys, "guest", tokenDigest(token), csrf)) return toResponse({ status: 403, code: "CSRF_INVALID" });
      actor = { mode: "guest", guestToken: token };
    } else if (mode === "customer") {
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
        return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
      }
      const claims = await supabaseAuthProvider(await createClient()).getClaims();
      if (!claims) return toResponse({ status: 401, code: "AUTH_REQUIRED" });
      actor = { mode: "customer", authUserId: claims.sub };
    } else {
      return toResponse({ status: 400, code: "INVALID_INPUT" });
    }
    const json = await readJson(request);
    if (!json.ok) return toResponse({ status: 400, code: "INVALID_INPUT" });
    return toResponse(await service.create(actor, json.body, request.headers.get("idempotency-key")));
  } catch {
    console.error("checkout request failed");
    return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
  }
}
