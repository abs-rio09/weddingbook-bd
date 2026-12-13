import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAuthProvider } from "@/server/auth/supabase-provider";
import { getMutateExecutor, getReadExecutor } from "@/server/db";
import { GuestConfigError, loadGuestKeys, tokenDigest } from "@/server/guest/crypto";
import { GUEST_COOKIE } from "@/server/guest/service";
import { createHistoryService, type Outcome, type ReadActor } from "@/server/history/service";
import { sqlHistoryStore } from "@/server/history/store";

const noStore = { "Cache-Control": "no-store" };

function toResponse(outcome: Outcome) {
  const requestId = randomUUID();
  return outcome.code
    ? NextResponse.json({ error: { code: outcome.code, message: outcome.code.replace(/_/g, " ").toLowerCase(), requestId } },
        { status: outcome.status, headers: noStore })
    : NextResponse.json({ data: outcome.body, meta: { requestId } }, { status: outcome.status, headers: noStore });
}

async function customerSub(): Promise<string | null | "unconfigured"> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return "unconfigured";
  const claims = await supabaseAuthProvider(await createClient()).getClaims();
  return claims?.sub ?? null;
}

/**
 * API-16 / API-17 (GET only, no CSRF needed). X-WB-Actor-Mode is required and never
 * falls back: customer = verified Supabase claims, guest = the booking-scope guest cookie.
 */
export async function runBookingRead(request: NextRequest, bookingId: string | null) {
  try {
    const read = getReadExecutor();
    const keys = loadGuestKeys(process.env);
    if (!read) return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
    const service = createHistoryService(sqlHistoryStore(read, getMutateExecutor()), keys);
    const mode = request.headers.get("x-wb-actor-mode");
    let actor: ReadActor;
    if (mode === "customer") {
      const sub = await customerSub();
      if (sub === "unconfigured") return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
      if (!sub) return toResponse({ status: 401, code: "AUTH_REQUIRED" });
      actor = { authUserId: sub, grantDigest: null };
    } else if (mode === "guest" && bookingId !== null) {
      const token = request.cookies.get(GUEST_COOKIE)?.value;
      if (!token) return toResponse({ status: 401, code: "GUEST_PROOF_REQUIRED" });
      actor = { authUserId: null, grantDigest: tokenDigest(token) };
    } else {
      return toResponse({ status: 400, code: "INVALID_INPUT" });  // history is customer-only
    }
    if (bookingId === null) {
      const params = Object.fromEntries(new URL(request.url).searchParams);
      return toResponse(await service.list(actor.authUserId!, params));
    }
    return toResponse(await service.detail(bookingId, actor));
  } catch (error) {
    if (error instanceof GuestConfigError) return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
    console.error("booking read failed");
    return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
  }
}
