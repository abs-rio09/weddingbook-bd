import "server-only";
import { randomUUID, timingSafeEqual, createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runAuth } from "@/server/auth";
import { supabaseAuthProvider } from "@/server/auth/supabase-provider";
import { getMutateExecutor, getPaymentExecutor } from "@/server/db";
import { csrfMatches, GuestConfigError, loadGuestKeys, tokenDigest, type GuestKeys } from "@/server/guest/crypto";
import { GUEST_COOKIE } from "@/server/guest/service";
import type { PaymentAdapter } from "@/server/payment/adapter";
import { fakeGateway } from "@/server/payment/fake";
import { actorFor, createPaymentService, type Outcome, type PaymentActor, type PaymentService } from "@/server/payment/service";
import { sslcommerzSandbox } from "@/server/payment/sslcommerz";
import { sqlPaymentStore } from "@/server/payment/store";
import { isTrustedOrigin, trustedOriginFor } from "@/server/security/origin";

const noStore = { "Cache-Control": "no-store" };
const isLocal = () => process.env.WB_ENV === "local" || process.env.WB_ENV === "test";

export function toResponse(outcome: Outcome) {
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

/** The local fake gateway exists only with WB_PAYMENT_MODE=fake in local/test and a signing key. */
export function fakeOrNull() {
  const key = process.env.WB_FAKE_GATEWAY_KEY;
  if (process.env.WB_PAYMENT_MODE !== "fake" || !isLocal() || !key || key.length < 32) return null;
  return fakeGateway({ key: Buffer.from(key) });
}

/** fake (local only) or sslcommerz sandbox (fixed sandbox host); anything else is unconfigured. */
function adapterOrNull(): PaymentAdapter | null {
  if (process.env.WB_PAYMENT_MODE === "fake") return fakeOrNull()?.adapter ?? null;
  const { SSLCOMMERZ_STORE_ID: storeId, SSLCOMMERZ_STORE_PASSWORD: storePassword } = process.env;
  if (process.env.WB_PAYMENT_MODE === "sandbox" && storeId && storePassword) return sslcommerzSandbox({ storeId, storePassword });
  return null;
}

function buildService(origin: string): PaymentService | null {
  const keys = keysOrNull();
  const adapter = adapterOrNull();
  const mutate = getMutateExecutor();
  const payment = getPaymentExecutor();
  if (!keys || !adapter || !mutate || !payment) return null;
  return createPaymentService(sqlPaymentStore(mutate, payment), adapter, keys, origin);
}

/**
 * API-19/20 (customer or guest booking scope). X-WB-Actor-Mode is required and never
 * falls back; POST needs the exact Origin and, for guests, the guest-session CSRF token.
 */
export async function runBookingPayment(
  request: NextRequest,
  action: (service: PaymentService, actor: PaymentActor) => Promise<Outcome>,
) {
  const origin = trustedOriginFor(request.url);
  const keys = keysOrNull();
  if (!origin || !keys) return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
  const write = request.method !== "GET";
  if (write && !isTrustedOrigin(request.headers.get("origin"), origin)) return toResponse({ status: 403, code: "CSRF_INVALID" });
  try {
    const service = buildService(origin);
    if (!service) return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
    const mode = request.headers.get("x-wb-actor-mode");
    let actor: PaymentActor;
    if (mode === "guest") {
      const token = request.cookies.get(GUEST_COOKIE)?.value;
      if (!token) return toResponse({ status: 401, code: "GUEST_PROOF_REQUIRED" });
      if (write && !csrfMatches(keys, "guest", tokenDigest(token), request.headers.get("x-csrf-token"))) {
        return toResponse({ status: 403, code: "CSRF_INVALID" });
      }
      actor = actorFor("guest", token);
    } else if (mode === "customer") {
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
        return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
      }
      const claims = await supabaseAuthProvider(await createClient()).getClaims();
      if (!claims) return toResponse({ status: 401, code: "AUTH_REQUIRED" });
      actor = actorFor("customer", claims.sub);
    } else {
      return toResponse({ status: 400, code: "INVALID_INPUT" });
    }
    return toResponse(await action(service, actor));
  } catch {
    console.error("payment request failed");
    return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
  }
}

/** API-54/55/56: live admin with AAL2 (runAuth: exact Origin, bounded JSON); the DB re-checks the role. */
export function runAdminPayment(
  request: NextRequest,
  action: (service: PaymentService, authUserId: string, body: unknown, key: string | null) => Promise<Outcome>,
) {
  return runAuth(request, async (auth, body) => {
    const decision = await auth.require(["admin"]);
    if (!decision.ok) return { status: decision.code === "AUTH_REQUIRED" ? 401 : 403, code: decision.code };
    const service = buildService(trustedOriginFor(request.url)!);
    if (!service) return { status: 503, code: "SERVICE_UNAVAILABLE" };
    return action(service, decision.actor.authUserId, body, request.headers.get("idempotency-key"));
  });
}

/** Bounded urlencoded/multipart provider form: known string fields only. */
async function readProviderForm(request: NextRequest): Promise<Record<string, string> | null> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > 16_384) return null;
  try {
    const data = await request.formData();
    const out: Record<string, string> = {};
    for (const name of ["tran_id", "val_id", "status", "amount", "currency"]) {
      const v = data.get(name);
      if (typeof v === "string") out[name] = v;
    }
    return out;
  } catch {
    return null;
  }
}

/**
 * API-21 IPN: acknowledged only after durable handling; a failure returns 503 so the
 * provider retries. The form is only a trigger: evidence comes from independent validation.
 */
export async function runIpn(request: NextRequest) {
  const origin = trustedOriginFor(request.url);
  const service = origin ? buildService(origin) : null;
  if (!service) return new NextResponse("unavailable", { status: 503, headers: noStore });
  const form = await readProviderForm(request);
  if (!form) return new NextResponse("invalid", { status: 400, headers: noStore });
  try {
    const result = await service.providerPost("ipn", form);
    return new NextResponse(result.ok ? "ok" : "invalid", { status: result.ok ? 200 : 400, headers: noStore });
  } catch {
    console.error("payment ipn failed");
    return new NextResponse("retry", { status: 503, headers: noStore });
  }
}

/**
 * API-22 browser return: the outcome in the URL is never trusted. Validation is attempted;
 * if it is not possible now the attempt stays due for polling. Always 303 to the fixed page.
 */
export async function runReturn(request: NextRequest, outcome: string) {
  const origin = trustedOriginFor(request.url);
  if (!origin) return new NextResponse(null, { status: 503, headers: noStore });
  const to = NextResponse.redirect(new URL("/booking/result", origin), { status: 303, headers: noStore });
  if (!["success", "fail", "cancel"].includes(outcome)) return to;
  const service = buildService(origin);
  const form = await readProviderForm(request);
  if (service && form) {
    try {
      await service.providerPost("return", form);
    } catch {
      console.error("payment return handling deferred");  // the poll job re-checks it
    }
  }
  return to;
}

const digest = (s: string) => createHash("sha256").update(s).digest();

/** Internal poll job: Bearer WB_JOB_AUTH_SECRET (timing-safe); refused when the secret is unset. */
export async function runPoll(request: NextRequest) {
  const secret = process.env.WB_JOB_AUTH_SECRET;
  const presented = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secret || secret.length < 32 || !timingSafeEqual(digest(secret), digest(presented))) {
    return toResponse({ status: 401, code: "AUTH_REQUIRED" });
  }
  const service = buildService(trustedOriginFor(request.url) ?? "http://localhost");
  if (!service) return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
  try {
    const outcomes = await service.pollOnce(20);
    return toResponse({ status: 200, body: { checked: outcomes.length, outcomes } });
  } catch {
    console.error("payment poll failed");
    return toResponse({ status: 503, code: "SERVICE_UNAVAILABLE" });
  }
}

export { buildService, readProviderForm };
