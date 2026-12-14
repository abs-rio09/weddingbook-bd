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

/** API-19 for a guest booking; same redirect allowlist as checkout. */
export async function startGuestPayment(bookingId: string, csrf: string, origin: string, fetcher: Fetch = fetch): Promise<PayOutcome> {
  try {
    const r = await fetcher(`/api/v1/bookings/${encodeURIComponent(bookingId)}/payment-attempts`, {
      method: "POST", credentials: "same-origin",
      headers: {
        "Content-Type": "application/json", "X-CSRF-Token": csrf, "X-WB-Actor-Mode": "guest",
        "Idempotency-Key": `wb-${crypto.randomUUID()}`,
      },
      body: "{}",
    });
    const json = (await r.json().catch(() => ({}))) as { data?: { hostedCheckoutUrl?: unknown }; error?: { code?: string } };
    if (r.status === 200 || r.status === 202) return { ok: true, redirect: safeRedirect(json.data?.hostedCheckoutUrl, origin) };
    const code = json.error?.code;
    if (code === "GUEST_PROOF_REQUIRED" || code === "CSRF_INVALID") return { ok: false, error: "expired_session" };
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
