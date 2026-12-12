import { createHmac } from "node:crypto";
import { z } from "zod";
import { destinationHmac, normalizeEmail, seal, tokenDigest, type GuestKeys } from "@/server/guest/crypto";

/**
 * Checkout use cases: API-64 policy, API-14 advisory quote, API-15 reservation.
 * Prices, advance, availability, eligibility and the hold are decided by the DB
 * routines; this layer validates input, encrypts contact fields and maps results.
 */
const minor = z.string().regex(/^(0|[1-9][0-9]{0,18})$/);
export const amounts = z.strictObject({ totalMinor: minor, advanceMinor: minor, balanceMinor: minor, currency: z.literal("BDT") });
export const policy = z.strictObject({
  policyId: z.uuid(), version: z.string().min(1).max(100), locale: z.enum(["en", "bn"]),
  termsPath: z.string().min(1).max(200), privacyPath: z.string().min(1).max(200), cancellationPath: z.string().min(1).max(200),
  contentDigest: z.string().regex(/^[a-f0-9]{64}$/), demoOnly: z.literal(true),
});
export const quote = z.strictObject({
  offerId: z.uuid(), workerId: z.uuid(), offerVersion: z.number().int().min(1), policyId: z.uuid(),
  eventDate: z.iso.date(), eventCityId: z.uuid(), available: z.boolean(), expiresAt: z.string(),
  ...amounts.shape,
});
export const bookingCreated = z.strictObject({
  id: z.uuid(), reference: z.string().min(1).max(64),
  status: z.enum(["pending_payment", "confirmed", "cancellation_requested", "cancelled", "expired", "completed"]),
  holdExpiresAt: z.string(), amounts, replay: z.boolean(),
});

export class BookingDbError extends Error {
  constructor(readonly sqlState: string) {
    super(sqlState);
  }
}

export type CreateArgs = {
  mode: "customer" | "guest"; authUserId: string | null; grantDigest: string | null; idempotencyKey: string;
  fingerprint: string; offerId: string; offerVersion: number; eventDate: string; eventCityId: string; eventType: string;
  guestCount: number | null; policyId: string; contactEmailHmac: string | null;
  contact: { name: string; email: string; phone: string; address: string; notes: string | null }; keyVersion: number;
};

export interface BookingStore {
  policy(): Promise<z.infer<typeof policy> | null>;
  quote(offerId: string, eventDate: string, eventCityId: string, guestCount: number | null): Promise<z.infer<typeof quote> | null>;
  create(args: CreateArgs): Promise<z.infer<typeof bookingCreated>>;
}

export type Outcome = { status: number; body?: unknown; code?: string };
export type Actor = { mode: "customer"; authUserId: string } | { mode: "guest"; guestToken: string };

const fail = (status: number, code: string): Outcome => ({ status, code });

const quoteBody = z.strictObject({
  offerId: z.uuid(), eventDate: z.iso.date(), eventCityId: z.uuid(), guestCount: z.number().int().min(1).max(100000).optional(),
});
const contactInput = z.strictObject({
  name: z.string().trim().min(1).max(150), email: z.email().max(254), phone: z.string().trim().min(1).max(32),
  address: z.string().trim().min(1).max(500), notes: z.string().trim().max(1000).optional(),
});
const createBody = z.strictObject({
  offerId: z.uuid(), offerVersion: z.number().int().min(1).max(2147483647), eventDate: z.iso.date(), eventCityId: z.uuid(),
  // The booking row keeps at most 50 characters (schema check).
  eventType: z.string().trim().min(1).max(50), guestCount: z.number().int().min(1).max(100000).optional(),
  contact: contactInput, policyId: z.uuid(), acceptedTerms: z.literal(true),
});
export const idempotencyKey = z.string().regex(/^[A-Za-z0-9._-]{16,128}$/);

const ERRORS: Record<string, Outcome> = {
  P0002: fail(404, "NOT_FOUND"),
  "42501": fail(403, "FORBIDDEN"),
  WB401: fail(401, "AUTH_REQUIRED"),
  WB402: fail(401, "GUEST_PROOF_REQUIRED"),
  WB409: fail(409, "DATE_UNAVAILABLE"),
  WB410: fail(409, "QUOTE_CHANGED"),
  WB411: fail(409, "POLICY_CHANGED"),
  WB412: fail(409, "IDEMPOTENCY_CONFLICT"),
  WB423: fail(422, "CITY_UNSUPPORTED"),
  WB503: fail(503, "SERVICE_UNAVAILABLE"),
  "22023": fail(400, "INVALID_INPUT"),
};
export const BOOKING_SQLSTATES = new Set(Object.keys(ERRORS));

async function run(action: () => Promise<Outcome>): Promise<Outcome> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof BookingDbError && ERRORS[error.sqlState]) return ERRORS[error.sqlState];
    throw error;
  }
}

/** Stable JSON (sorted keys) so the same request always yields the same fingerprint. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical((value as Record<string, unknown>)[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Keyed fingerprint: contact PII is never stored in plain or as an unkeyed hash. */
export const requestFingerprint = (keys: GuestKeys, body: unknown) =>
  createHmac("sha256", keys.otp).update(`idem|booking.create|${canonical(body)}`).digest("base64url");

export function createBookingService(store: BookingStore, keys: GuestKeys) {
  return {
    /** API-64 */
    async policy(): Promise<Outcome> {
      const p = await store.policy();
      return p ? { status: 200, body: p } : fail(503, "SERVICE_UNAVAILABLE");
    },

    /** API-14: advisory only, nothing is reserved. */
    async quote(input: unknown): Promise<Outcome> {
      const body = quoteBody.safeParse(input);
      if (!body.success) return fail(400, "INVALID_INPUT");
      return run(async () => {
        const q = await store.quote(body.data.offerId, body.data.eventDate, body.data.eventCityId, body.data.guestCount ?? null);
        return q ? { status: 200, body: q } : fail(404, "NOT_FOUND");
      });
    },

    /** API-15: 201 on create, 200 on an exact retry of the same Idempotency-Key. */
    async create(actor: Actor, input: unknown, key: string | null): Promise<Outcome> {
      if (!idempotencyKey.safeParse(key).success) return fail(400, "INVALID_INPUT");
      const parsed = createBody.safeParse(input);
      if (!parsed.success) return fail(400, "INVALID_INPUT");
      const b = parsed.data;
      const ct = (field: string, value: string) => seal(keys, `booking-contact:${field}`, value).ciphertext;
      const email = normalizeEmail(b.contact.email);
      return run(async () => {
        const created = await store.create({
          mode: actor.mode,
          authUserId: actor.mode === "customer" ? actor.authUserId : null,
          grantDigest: actor.mode === "guest" ? tokenDigest(actor.guestToken) : null,
          idempotencyKey: key!, fingerprint: requestFingerprint(keys, b),
          offerId: b.offerId, offerVersion: b.offerVersion, eventDate: b.eventDate, eventCityId: b.eventCityId,
          eventType: b.eventType, guestCount: b.guestCount ?? null, policyId: b.policyId,
          contactEmailHmac: actor.mode === "guest" ? destinationHmac(keys, email) : null,
          contact: {
            name: ct("name", b.contact.name), email: ct("email", email), phone: ct("phone", b.contact.phone),
            address: ct("address", b.contact.address), notes: b.contact.notes ? ct("notes", b.contact.notes) : null,
          },
          keyVersion: keys.data.current,
        });
        const { replay, ...data } = created;
        return { status: replay ? 200 : 201, body: data };
      });
    },
  };
}
