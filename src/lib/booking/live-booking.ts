import { safeRedirect } from "@/lib/booking/checkout-driver";
import type { PaymentStatus } from "@/lib/types/payment";

/** API-17 detail as the browser sees it: masked contact, embedded API-20 summary (null if unavailable). */
export type LiveBooking = {
  id: string; reference: string;
  status: "pending_payment" | "confirmed" | "cancellation_requested" | "cancelled" | "expired" | "completed";
  eventDate: string; eventType: string;
  eventCity: { nameEn: string; nameBn: string | null };
  worker: { slug: string; displayName: string };
  offer: { title?: unknown };
  amounts: { totalMinor: string; advanceMinor: string; balanceMinor: string };
  holdExpiresAt: string | null;
  contact: { name: string; email: string; phone: string } | null;
  payment: PaymentStatus | null;
};

type Fetch = typeof fetch;
export type PayOutcome = { ok: true; redirect: string | null } | { ok: false; error: "expired_session" | "unavailable" | "invalid_state" };

/** Who acts on a live booking: a guest grant (with its CSRF token) or the signed-in customer. */
export type BookingActor = { mode: "guest"; csrf: string } | { mode: "customer" };

const actorHeaders = (actor: BookingActor): Record<string, string> => actor.mode === "guest"
  ? { "X-WB-Actor-Mode": "guest", "X-CSRF-Token": actor.csrf }
  : { "X-WB-Actor-Mode": "customer" };

/** API-19 for a guest or customer booking; same redirect allowlist as checkout. */
export async function startPayment(bookingId: string, actor: BookingActor, origin: string, fetcher: Fetch = fetch): Promise<PayOutcome> {
  try {
    const r = await fetcher(`/api/v1/bookings/${encodeURIComponent(bookingId)}/payment-attempts`, {
      method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...actorHeaders(actor), "Idempotency-Key": `wb-${crypto.randomUUID()}` },
      body: "{}",
    });
    const json = (await r.json().catch(() => ({}))) as { data?: { hostedCheckoutUrl?: unknown }; error?: { code?: string } };
    if (r.status === 200 || r.status === 202) return { ok: true, redirect: safeRedirect(json.data?.hostedCheckoutUrl, origin) };
    const code = json.error?.code;
    if (code === "GUEST_PROOF_REQUIRED" || code === "CSRF_INVALID" || code === "AUTH_REQUIRED") return { ok: false, error: "expired_session" };
    if (code === "INVALID_STATE" || code === "PAYMENT_UNRESOLVED") return { ok: false, error: "invalid_state" };
    return { ok: false, error: "unavailable" };
  } catch {
    return { ok: false, error: "unavailable" };
  }
}

export type TrackError = "invalid_code" | "rate_limited" | "expired_session" | "unavailable";
export type TrackResult<T> = { ok: true; value: T } | { ok: false; error: TrackError };

/** Guest tracking through API-11 (purpose track), API-12 and API-17. Generic answers, no enumeration. */
export function liveTracker(preCsrf: string, fetcher: Fetch = fetch) {
  let challengeId: string | null = null;
  async function post(path: string, body: unknown) {
    try {
      const r = await fetcher(path, {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": preCsrf }, body: JSON.stringify(body),
      });
      const json = (await r.json().catch(() => ({}))) as { data?: Record<string, unknown>; error?: { code?: string } };
      return { status: r.status, data: json.data ?? null, code: json.error?.code ?? null };
    } catch {
      return { status: 0, data: null, code: null };
    }
  }
  const fail = (code: string | null): { ok: false; error: TrackError } => ({
    ok: false,
    error: code === "INVALID_PROOF" ? "invalid_code" : code === "RATE_LIMITED" ? "rate_limited"
      : code === "CSRF_INVALID" ? "expired_session" : "unavailable",
  });
  return {
    async request(reference: string, email: string): Promise<TrackResult<null>> {
      const r = await post("/api/v1/guest/challenges", { purpose: "track", email: email.trim(), reference: reference.trim().toUpperCase() });
      if (r.status !== 202 || typeof r.data?.challengeId !== "string") return fail(r.code);
      challengeId = r.data.challengeId;
      return { ok: true, value: null };
    },
    async verify(code: string): Promise<TrackResult<LiveBooking>> {
      if (!challengeId) return { ok: false, error: "expired_session" };
      const v = await post(`/api/v1/guest/challenges/${encodeURIComponent(challengeId)}/verify`, { code: code.trim() });
      if (v.status !== 200 || typeof v.data?.bookingId !== "string") return fail(v.code);
      try {
        const r = await fetcher(`/api/v1/bookings/${encodeURIComponent(v.data.bookingId)}`, {
          credentials: "same-origin", headers: { "X-WB-Actor-Mode": "guest" },
        });
        const json = (await r.json().catch(() => ({}))) as { data?: LiveBooking };
        return r.status === 200 && json.data ? { ok: true, value: json.data } : fail(null);
      } catch {
        return fail(null);
      }
    },
  };
}

export type CancelError = "invalid_code" | "rate_limited" | "step_up" | "invalid_state" | "expired_session" | "unavailable";
export type CancelResult<T> = { ok: true; value: T } | { ok: false; error: CancelError };

const CANCEL_ERRORS: Record<string, CancelError> = {
  INVALID_PROOF: "invalid_code", RATE_LIMITED: "rate_limited", STEP_UP_REQUIRED: "step_up", INVALID_STATE: "invalid_state",
  GUEST_PROOF_REQUIRED: "expired_session", CSRF_INVALID: "expired_session", AUTH_REQUIRED: "expired_session",
};

/**
 * API-18 cancellation. Customers cancel directly. Guests first prove the booking email
 * again (API-11 purpose step_up, API-12); the DB checks that fresh step-up. One
 * Idempotency-Key per panel, so a retried click replays instead of failing.
 */
export function bookingCanceller(bookingId: string, actor: BookingActor, preCsrf: string | null, fetcher: Fetch = fetch) {
  const key = `wb-${crypto.randomUUID()}`;
  let challengeId: string | null = null;
  let current = actor;
  async function post(path: string, headers: Record<string, string>, body: unknown) {
    try {
      const r = await fetcher(path, {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body),
      });
      const json = (await r.json().catch(() => ({}))) as { data?: Record<string, unknown>; error?: { code?: string } };
      return { status: r.status, data: json.data ?? null, code: json.error?.code ?? null };
    } catch {
      return { status: 0, data: null, code: null };
    }
  }
  const fail = (code: string | null): { ok: false; error: CancelError } => ({ ok: false, error: (code && CANCEL_ERRORS[code]) || "unavailable" });
  return {
    needsCode: actor.mode === "guest",
    async requestCode(): Promise<CancelResult<null>> {
      if (!preCsrf) return { ok: false, error: "expired_session" };
      const r = await post("/api/v1/guest/challenges", { "X-CSRF-Token": preCsrf }, { purpose: "step_up" });
      if (r.status !== 202 || typeof r.data?.challengeId !== "string") return fail(r.code);
      challengeId = r.data.challengeId;
      return { ok: true, value: null };
    },
    async verify(code: string): Promise<CancelResult<null>> {
      if (!challengeId || !preCsrf) return { ok: false, error: "expired_session" };
      const r = await post(`/api/v1/guest/challenges/${encodeURIComponent(challengeId)}/verify`, { "X-CSRF-Token": preCsrf }, { code: code.trim() });
      if (r.status !== 200 || typeof r.data?.csrfToken !== "string") return fail(r.code);
      current = { mode: "guest", csrf: r.data.csrfToken };
      return { ok: true, value: null };
    },
    async cancel(reason: string): Promise<CancelResult<"cancelled" | "cancellation_requested">> {
      const r = await post(`/api/v1/bookings/${encodeURIComponent(bookingId)}/cancel`,
        { ...actorHeaders(current), "Idempotency-Key": key }, { reason: reason.trim() });
      const status = r.data?.status;
      if ((r.status === 200 || r.status === 201) && (status === "cancelled" || status === "cancellation_requested")) return { ok: true, value: status };
      return fail(r.code);
    },
  };
}
