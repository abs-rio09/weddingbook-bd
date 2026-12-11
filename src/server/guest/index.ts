import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getMutateExecutor, getReadExecutor } from "@/server/db";
import { csrfMatches, csrfToken, GuestConfigError, loadGuestKeys, tokenDigest, type CsrfBinding, type GuestKeys } from "@/server/guest/crypto";
import { createGuestService, GUEST_COOKIE, PRE_COOKIE, type GuestContext, type GuestOutcome, type GuestService } from "@/server/guest/service";
import { sqlGuestStore } from "@/server/guest/store";
import { isTrustedOrigin, trustedOriginFor } from "@/server/security/origin";

const noStore = { "Cache-Control": "no-store" };

function keysOrNull(): GuestKeys | null {
  try {
    return loadGuestKeys(process.env);
  } catch (error) {
    if (error instanceof GuestConfigError) return null;
    throw error;
  }
}

function toResponse(outcome: GuestOutcome) {
  const headers: Record<string, string> = { ...noStore };
  if (outcome.retryAfter) headers["Retry-After"] = String(outcome.retryAfter);
  const requestId = randomUUID();
  const response = outcome.status === 204
    ? new NextResponse(null, { status: 204, headers })
    : outcome.code
      ? NextResponse.json({ error: { code: outcome.code, message: outcome.code.replace(/_/g, " ").toLowerCase(), requestId } },
          { status: outcome.status, headers })
      : NextResponse.json({ data: outcome.body, meta: { requestId } }, { status: outcome.status, headers });
  for (const c of outcome.cookies ?? []) {
    response.cookies.set(c.name, c.value, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: c.maxAge });
  }
  return response;
}

/** Client IP for rate limiting only (HMAC'd before storage). Trust the platform's first hop. */
function clientIp(request: NextRequest) {
  return request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/**
 * Shared wrapper for guest routes: exact Origin + session-bound X-CSRF-Token on writes,
 * bounded strict JSON, 503 when keys or database are not configured.
 */
export async function runGuest(
  request: NextRequest,
  csrf: CsrfBinding | null,
  action: (service: GuestService, body: unknown, ctx: GuestContext) => Promise<GuestOutcome>,
) {
  const origin = trustedOriginFor(request.url);
  const keys = keysOrNull();
  const read = getReadExecutor();
  const mutate = getMutateExecutor();
  if (!origin || !keys || !read || !mutate) return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });

  const ctx: GuestContext = {
    preToken: request.cookies.get(PRE_COOKIE)?.value ?? null,
    guestToken: request.cookies.get(GUEST_COOKIE)?.value ?? null,
    ip: clientIp(request),
  };
  let body: unknown = undefined;
  if (request.method !== "GET") {
    if (!isTrustedOrigin(request.headers.get("origin"), origin)) return toResponse({ status: 403, code: "CSRF_INVALID" });
    const token = csrf === "pre" ? ctx.preToken : ctx.guestToken;
    if (csrf && (!token || !csrfMatches(keys, csrf, tokenDigest(token), request.headers.get("x-csrf-token")))) {
      return toResponse({ status: 403, code: "CSRF_INVALID" });
    }
    const text = await request.text();
    if (text.length > 4096) return toResponse({ status: 400, code: "INVALID_INPUT" });
    try {
      body = text ? JSON.parse(text) : {};
    } catch {
      return toResponse({ status: 400, code: "INVALID_INPUT" });
    }
  }
  try {
    const service = createGuestService(sqlGuestStore(read, mutate), keys, { from: process.env.WB_MAIL_FROM ?? "no-reply@example.invalid" });
    return toResponse(await action(service, body, ctx));
  } catch {
    console.error("guest request failed");
    return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
  }
}

/**
 * Page bootstrap for guest forms: the CSRF token bound to the current pre-session
 * (cookie set by src/proxy.ts) or guest session. Render it into the page, never a URL.
 */
export async function getGuestCsrfToken(binding: CsrfBinding = "pre"): Promise<string | null> {
  const keys = keysOrNull();
  const jar = await cookies();
  const token = jar.get(binding === "pre" ? PRE_COOKIE : GUEST_COOKIE)?.value;
  return keys && token ? csrfToken(keys, binding, tokenDigest(token)) : null;
}
