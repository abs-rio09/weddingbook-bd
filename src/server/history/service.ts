import { z } from "zod";
import { createHmac } from "node:crypto";
import { open, type GuestKeys } from "@/server/guest/crypto";

/** API-16 / API-17 read model. Contact fields arrive as ciphertext and leave masked. */
const minor = z.string().regex(/^(0|[1-9][0-9]{0,18})$/);
const status = z.enum(["pending_payment", "confirmed", "cancellation_requested", "cancelled", "expired", "completed"]);
const worker = z.object({ slug: z.string(), displayName: z.string() });

export const listResult = z.strictObject({
  items: z.array(z.strictObject({
    id: z.uuid(), reference: z.string(), status, eventDate: z.string(), title: z.string().nullable(), worker,
    totalMinor: minor, advanceMinor: minor, currency: z.literal("BDT"), holdExpiresAt: z.string().nullable(),
    createdAt: z.string(),
  })).max(50),
  nextCursor: z.strictObject({ createdAt: z.string(), id: z.uuid() }).nullable(),
});

export const detailResult = z.object({
  id: z.uuid(), reference: z.string(), status, eventDate: z.string(), eventType: z.string(),
  guestCount: z.number().int().nullable(),
  eventCity: z.object({ id: z.uuid(), nameEn: z.string(), nameBn: z.string().nullable() }),
  worker: worker.extend({ id: z.uuid() }),
  offer: z.record(z.string(), z.unknown()),
  amounts: z.object({ totalMinor: minor, advanceMinor: minor, balanceMinor: minor, currency: z.literal("BDT") }),
  holdExpiresAt: z.string().nullable(), confirmedAt: z.string().nullable(), cancelledAt: z.string().nullable(),
  reviewRequired: z.boolean(), createdAt: z.string(), owner: z.enum(["customer", "guest"]),
  allowedActions: z.array(z.enum(["pay_advance"])),
  contact: z.object({ nameCiphertext: z.string(), emailCiphertext: z.string(), phoneCiphertext: z.string() }).nullable(),
});

export const cancelResult = z.strictObject({
  bookingId: z.uuid(), status: z.enum(["cancelled", "cancellation_requested"]), replay: z.boolean(),
});

export class HistoryDbError extends Error {
  constructor(readonly sqlState: string) {
    super(sqlState);
  }
}

export type ReadActor = { authUserId: string | null; grantDigest: string | null };
export type Cursor = { createdAt: string; id: string };

export interface HistoryStore {
  list(authUserId: string, status: string | null, after: Cursor | null, limit: number): Promise<z.infer<typeof listResult>>;
  detail(bookingId: string, actor: ReadActor): Promise<z.infer<typeof detailResult>>;
  cancel(bookingId: string, actor: ReadActor, key: string, fingerprint: string, reason: string):
    Promise<z.infer<typeof cancelResult>>;
  /** API-20 summary for the same actor; null when the payment pool is not configured. */
  payment(bookingId: string, actor: ReadActor): Promise<unknown | null>;
}

export type Outcome = { status: number; body?: unknown; code?: string };
const fail = (status: number, code: string): Outcome => ({ status, code });
const ERRORS: Record<string, Outcome> = {
  P0002: fail(404, "NOT_FOUND"), "42501": fail(403, "FORBIDDEN"), "22023": fail(400, "INVALID_INPUT"),
  WB403: fail(403, "STEP_UP_REQUIRED"), WB412: fail(409, "IDEMPOTENCY_CONFLICT"), WB424: fail(409, "INVALID_STATE"),
};
export const HISTORY_SQLSTATES = new Set(Object.keys(ERRORS));

async function run(action: () => Promise<Outcome>): Promise<Outcome> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof HistoryDbError && ERRORS[error.sqlState]) return ERRORS[error.sqlState];
    throw error;
  }
}

/** "b***@example.invalid": first character of the local part and the domain only. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at < 1) return "***";
  return `${Array.from(email.slice(0, at))[0]}***${email.slice(at)}`;
}
/** Last two digits only. */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, "");
  return digits.length < 4 ? "***" : `***${digits.slice(-2)}`;
}
/** First character only (works for Bangla grapheme starts as code points). */
export function maskName(name: string): string {
  const first = Array.from(name.trim())[0];
  return first ? `${first}***` : "***";
}

const idempotencyKey = z.string().regex(/^[A-Za-z0-9._-]{16,128}$/);
const cancelBody = z.strictObject({ reason: z.string().trim().min(1).max(1000) });

const query = z.object({
  status: status.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().max(200).optional(),
});

/** Opaque cursor: base64url JSON {createdAt,id}. Malformed cursors are invalid input. */
export const encodeCursor = (c: Cursor) => Buffer.from(JSON.stringify(c)).toString("base64url");
export function decodeCursor(value: string): Cursor | null {
  try {
    const c = z.strictObject({ createdAt: z.iso.datetime({ offset: true }), id: z.uuid() })
      .safeParse(JSON.parse(Buffer.from(value, "base64url").toString("utf8")));
    return c.success ? c.data : null;
  } catch {
    return null;
  }
}

/** Keyed fingerprint of the cancel request (the reason is never stored unkeyed in idempotency rows). */
export const cancelFingerprint = (keys: GuestKeys, bookingId: string, reason: string) =>
  createHmac("sha256", keys.otp).update(`idem|booking.cancel|${bookingId}|${reason}`).digest("base64url");

export function createHistoryService(store: HistoryStore, keys: GuestKeys) {
  function reveal(field: "name" | "email" | "phone", ciphertext: string): string {
    try {
      return open(keys, `booking-contact:${field}`, ciphertext);
    } catch {
      return "";  // unreadable (rotated key, fixture): show the mask only
    }
  }
  return {
    /** API-16: active customer only. */
    async list(authUserId: string, params: Record<string, string | undefined>): Promise<Outcome> {
      const q = query.safeParse(params);
      if (!q.success) return fail(400, "INVALID_INPUT");
      const after = q.data.cursor ? decodeCursor(q.data.cursor) : null;
      if (q.data.cursor && !after) return fail(400, "INVALID_INPUT");
      return run(async () => {
        const page = await store.list(authUserId, q.data.status ?? null, after, q.data.limit);
        return { status: 200, body: { items: page.items, nextCursor: page.nextCursor ? encodeCursor(page.nextCursor) : null } };
      });
    },
    /** API-17: own booking with masked contact and the API-20 payment summary. */
    async detail(bookingId: string, actor: ReadActor): Promise<Outcome> {
      if (!z.uuid().safeParse(bookingId).success) return fail(404, "NOT_FOUND");
      return run(async () => {
        const d = await store.detail(bookingId, actor);
        const { contact, ...rest } = d;
        const masked = contact && {
          name: maskName(reveal("name", contact.nameCiphertext)),
          email: maskEmail(reveal("email", contact.emailCiphertext)),
          phone: maskPhone(reveal("phone", contact.phoneCiphertext)),
        };
        let payment: unknown | null = null;
        try {
          payment = await store.payment(bookingId, actor);
        } catch {
          payment = null;  // the booking still shows; the client can poll API-20
        }
        return { status: 200, body: { ...rest, contact: masked, payment } };
      });
    },
    /**
     * API-18: pending -> cancelled (hold released); confirmed -> cancellation_requested.
     * Guests need a fresh step-up (API-11 purpose step_up) for this booking; else 403 STEP_UP_REQUIRED.
     */
    async cancel(bookingId: string, actor: ReadActor, input: unknown, key: string | null): Promise<Outcome> {
      if (!z.uuid().safeParse(bookingId).success) return fail(404, "NOT_FOUND");
      const body = cancelBody.safeParse(input);
      if (!body.success || !idempotencyKey.safeParse(key).success) return fail(400, "INVALID_INPUT");
      return run(async () => {
        const r = await store.cancel(bookingId, actor, key!, cancelFingerprint(keys, bookingId, body.data.reason), body.data.reason);
        return { status: 200, body: { bookingId: r.bookingId, status: r.status } };
      });
    },
  };
}
