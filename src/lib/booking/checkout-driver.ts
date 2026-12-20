import { PREVIEW_CODE, type CheckoutContext } from "@/lib/catalog/mock-checkout";

/**
 * Checkout actions behind the booking form (B06-08). The mock driver keeps the
 * fictional preview; the live driver calls API-14, API-11, API-12, API-15 and API-19
 * with the session-bound CSRF tokens. Neither trusts its own result as payment proof.
 */
export type Amounts = { totalMinor: string; advanceMinor: string; balanceMinor: string };
export type CheckoutError =
  | "date_unavailable" | "rate_limited" | "invalid_code" | "quote_changed" | "expired_session" | "unavailable";
export type Result<T> = { ok: true; value: T } | { ok: false; error: CheckoutError };
export type EventInput = { date: string; eventType: string };
export type BookingInput = EventInput & { name: string; email: string; phone: string; address: string; notes: string };
export type Booked = { reference: string; redirect: string | null };

export interface CheckoutDriver {
  readonly live: boolean;
  readonly codeLength: 6 | 8;
  quote(input: EventInput): Promise<Result<Amounts>>;
  start(email: string): Promise<Result<null>>;
  verify(code: string): Promise<Result<null>>;
  book(input: BookingInput): Promise<Result<Booked>>;
}

export const EVENT_TYPES = ["wedding", "holud", "reception", "engagement", "other"] as const;

export function mockDriver(context: CheckoutContext): CheckoutDriver {
  const { priceMinor, estimatedAdvanceMinor } = context.offer;
  const amounts = {
    totalMinor: priceMinor, advanceMinor: estimatedAdvanceMinor,
    balanceMinor: (BigInt(priceMinor) - BigInt(estimatedAdvanceMinor)).toString(),
  };
  return {
    live: false,
    codeLength: 6,
    quote: async () => ({ ok: true, value: amounts }),
    start: async () => ({ ok: true, value: null }),
    verify: async (code) => (code.trim() === PREVIEW_CODE ? { ok: true, value: null } : { ok: false, error: "invalid_code" }),
    book: async () => ({ ok: true, value: { reference: `WB-DEMO-${context.offer.id.slice(0, 4).toUpperCase()}`, redirect: null } }),
  };
}

/**
 * actor "customer": a signed-in customer books with X-WB-Actor-Mode customer (verified
 * session, Origin-checked, no email code); prefill comes from their own profile.
 */
export type LiveConfig = {
  preCsrf: string; eventCityId: string; offerId: string;
  actor?: "guest" | "customer"; prefill?: { name: string; phone: string };
};
type Fetch = typeof fetch;
type Json = { data?: Record<string, unknown>; error?: { code?: string } };

const ERROR_CODES: Record<string, CheckoutError> = {
  DATE_UNAVAILABLE: "date_unavailable", RATE_LIMITED: "rate_limited", INVALID_PROOF: "invalid_code",
  QUOTE_CHANGED: "quote_changed", POLICY_CHANGED: "quote_changed", GUEST_PROOF_REQUIRED: "expired_session",
  CSRF_INVALID: "expired_session",
};

/** Only same-origin paths or the fixed SSLCommerz sandbox host may receive the browser. */
export function safeRedirect(url: unknown, origin: string): string | null {
  if (typeof url !== "string") return null;
  try {
    const parsed = new URL(url, origin);
    if (parsed.origin === origin || parsed.origin === "https://sandbox.sslcommerz.com") return parsed.toString();
  } catch {
    return null;
  }
  return null;
}

const idemKey = () => `wb-${crypto.randomUUID()}`;

export function liveDriver(config: LiveConfig, origin: string, fetcher: Fetch = fetch): CheckoutDriver {
  const customer = config.actor === "customer";
  let challengeId: string | null = null;
  let guestCsrf: string | null = null;
  let quote: Record<string, unknown> | null = null;
  // Kept for the whole form so a retried click replays instead of double-booking.
  const bookingKey = idemKey();
  const paymentKey = idemKey();
  let booking: { id: string; reference: string } | null = null;

  async function call(path: string, csrf: string | null, body: unknown, extra: Record<string, string> = {}) {
    try {
      const response = await fetcher(path, {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json", ...(csrf ? { "X-CSRF-Token": csrf } : {}), ...extra },
        body: JSON.stringify(body),
      });
      const json = (await response.json().catch(() => ({}))) as Json;
      return { status: response.status, data: json.data ?? null, code: json.error?.code ?? null };
    } catch {
      return { status: 0, data: null, code: null };
    }
  }
  const failure = (code: string | null): { ok: false; error: CheckoutError } => ({
    ok: false, error: (code && ERROR_CODES[code]) || "unavailable",
  });

  return {
    live: true,
    codeLength: 8,
    async quote({ date }) {
      const r = await call("/api/v1/checkout/quote", config.preCsrf,
        { offerId: config.offerId, eventDate: date, eventCityId: config.eventCityId });
      if (r.status !== 200 || !r.data) return failure(r.code);
      if (r.data.available !== true) return { ok: false, error: "date_unavailable" };
      quote = r.data;
      return { ok: true, value: {
        totalMinor: String(r.data.totalMinor), advanceMinor: String(r.data.advanceMinor), balanceMinor: String(r.data.balanceMinor),
      } };
    },
    async start(email) {
      if (customer) return { ok: true, value: null }; // the verified session is the proof
      const r = await call("/api/v1/guest/challenges", config.preCsrf, { purpose: "checkout", email: email.trim() });
      if (r.status !== 202 || typeof r.data?.challengeId !== "string") return failure(r.code);
      challengeId = r.data.challengeId;
      return { ok: true, value: null };
    },
    async verify(code) {
      if (customer) return { ok: true, value: null };
      if (!challengeId) return { ok: false, error: "expired_session" };
      const r = await call(`/api/v1/guest/challenges/${encodeURIComponent(challengeId)}/verify`, config.preCsrf,
        { code: code.trim() });
      if (r.status !== 200 || typeof r.data?.csrfToken !== "string") return failure(r.code);
      guestCsrf = r.data.csrfToken;
      return { ok: true, value: null };
    },
    async book(input) {
      if ((!customer && !guestCsrf) || !quote) return { ok: false, error: "expired_session" };
      const mode = { "X-WB-Actor-Mode": customer ? "customer" : "guest" };
      const csrf = customer ? null : guestCsrf;
      if (!booking) {
        const r = await call("/api/v1/bookings", csrf, {
          offerId: config.offerId, offerVersion: quote.offerVersion, eventDate: input.date, eventCityId: config.eventCityId,
          eventType: input.eventType, policyId: quote.policyId, acceptedTerms: true,
          contact: {
            name: input.name.trim(), email: input.email.trim(), phone: input.phone.trim(), address: input.address.trim(),
            ...(input.notes.trim() ? { notes: input.notes.trim() } : {}),
          },
        }, { ...mode, "Idempotency-Key": bookingKey });
        if ((r.status !== 201 && r.status !== 200) || typeof r.data?.id !== "string") return failure(r.code);
        booking = { id: r.data.id, reference: String(r.data.reference) };
      }
      const p = await call(`/api/v1/bookings/${encodeURIComponent(booking.id)}/payment-attempts`, csrf, {},
        { ...mode, "Idempotency-Key": paymentKey });
      // The booking exists either way; without a checkout URL it is found later (track or My bookings).
      const redirect = p.status === 200 ? safeRedirect(p.data?.hostedCheckoutUrl, origin) : null;
      return { ok: true, value: { reference: booking.reference, redirect } };
    },
  };
}
