import type { SqlExecutor } from "@/server/catalog/repository";
import { BOOKING_SQLSTATES, BookingDbError, bookingCreated, policy, quote, type BookingStore } from "@/server/booking/service";

async function call(sql: SqlExecutor, text: string, values: unknown[]) {
  try {
    const { rows } = await sql(text, values);
    return rows[0]?.result;
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code && BOOKING_SQLSTATES.has(code)) throw new BookingDbError(code);
    throw error;
  }
}

/** Routines from migration 20261212000200: reads via app_read, create via app_mutate. */
export function sqlBookingStore(read: SqlExecutor, mutate: SqlExecutor | null): BookingStore {
  return {
    async policy() {
      const r = await call(read, "select app_api.policy_current() as result", []);
      return r ? policy.parse(r) : null;
    },
    async quote(offerId, eventDate, eventCityId, guestCount) {
      const r = await call(read, "select app_api.checkout_quote($1::uuid, $2::date, $3::uuid, $4::int) as result",
        [offerId, eventDate, eventCityId, guestCount]);
      return r ? quote.parse(r) : null;
    },
    async create(a) {
      if (!mutate) throw new Error("booking writes are not configured");
      const r = await call(mutate,
        `select app_api.booking_create($1, $2::uuid, $3, $4, $5, $6::uuid, $7::int, $8::date, $9::uuid, $10, $11::int,
           $12::uuid, $13, $14, $15, $16, $17, $18, $19::int) as result`,
        [a.mode, a.authUserId, a.grantDigest, a.idempotencyKey, a.fingerprint, a.offerId, a.offerVersion, a.eventDate,
          a.eventCityId, a.eventType, a.guestCount, a.policyId, a.contactEmailHmac, a.contact.name, a.contact.email,
          a.contact.phone, a.contact.address, a.contact.notes, a.keyVersion]);
      return bookingCreated.parse(r);
    },
  };
}
