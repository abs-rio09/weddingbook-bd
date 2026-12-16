import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getMutateExecutor, getReadExecutor } from "@/server/db";
import { sqlIdentityStore } from "@/server/auth/identity-store";
import { createAuthService, type AuthService, type Outcome } from "@/server/auth/service";
import { supabaseAuthProvider } from "@/server/auth/supabase-provider";
import { isTrustedOrigin, trustedOriginFor } from "@/server/security/origin";

const noStore = { "Cache-Control": "no-store" };

function errorBody(code: string) {
  return { error: { code, message: code.replace(/_/g, " ").toLowerCase(), requestId: randomUUID() } };
}

function toResponse(outcome: Outcome) {
  if (outcome.status === 204) return new NextResponse(null, { status: 204, headers: noStore });
  if (outcome.code) return NextResponse.json(errorBody(outcome.code), { status: outcome.status, headers: noStore });
  return NextResponse.json({ data: outcome.body, meta: { requestId: randomUUID() } }, { status: outcome.status, headers: noStore });
}

/** Auth service for routes and server pages; null when Supabase Auth or the read pool is not configured. */
export async function buildService(origin: string): Promise<AuthService | null> {
  const read = getReadExecutor();
  if (!read || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return null;
  const supabase = await createClient();
  return createAuthService(supabaseAuthProvider(supabase), sqlIdentityStore(read, getMutateExecutor()), origin);
}

/**
 * Shared wrapper for auth routes: trusted Origin for every non-GET request (CSRF),
 * strict JSON body, 503 when auth is not configured, no internals in errors.
 */
export async function runAuth(
  request: NextRequest,
  action: (service: AuthService, body: unknown) => Promise<Outcome>,
) {
  const origin = trustedOriginFor(request.url);
  if (!origin) return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
  if (request.method !== "GET" && !isTrustedOrigin(request.headers.get("origin"), origin)) {
    return toResponse({ status: 403, code: "CSRF_INVALID" });
  }
  let body: unknown = undefined;
  if (request.method !== "GET") {
    const text = await request.text();
    if (text.length > 4096) return toResponse({ status: 400, code: "INVALID_INPUT" });
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        return toResponse({ status: 400, code: "INVALID_INPUT" });
      }
    }
  }
  try {
    const service = await buildService(origin);
    if (!service) return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
    return toResponse(await action(service, body));
  } catch {
    console.error("auth request failed");
    return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
  }
}
