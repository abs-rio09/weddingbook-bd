import { randomBytes } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { BookingDbError, createBookingService, requestFingerprint, type BookingStore, type CreateArgs } from "@/server/booking/service";
import { destinationHmac, loadGuestKeys, open, tokenDigest } from "@/server/guest/crypto";

const k = () => randomBytes(32).toString("base64url");
const keys = loadGuestKeys({ WB_GUEST_OTP_HMAC_KEY: k(), WB_CONTACT_LOOKUP_HMAC_KEY: k(), WB_CSRF_KEY: k(), WB_DATA_KEYSET: `1:${k()}` });
const U = (n: number) => `${n}${n}${n}${n}${n}${n}${n}${n}-${n}${n}${n}${n}-4${n}${n}${n}-8${n}${n}${n}-${String(n).repeat(12)}`;
const KEY = "booking-key-0000000001";
const body = {
  offerId: U(1), offerVersion: 1, eventDate: "2027-02-10", eventCityId: U(2), eventType: "wedding", guestCount: 120,
  contact: { name: "Demo Guest", email: "Guest@Example.INVALID", phone: "+8801000000000", address: "Demo address" },
  policyId: U(3), acceptedTerms: true,
};
const created = { id: U(4), reference: "WB-ABCDEF123456", status: "pending_payment" as const, holdExpiresAt: "2027-01-01T00:15:00Z",
  amounts: { totalMinor: "850000", advanceMinor: "255000", balanceMinor: "595000", currency: "BDT" as const } };

function store(over: Partial<BookingStore> = {}): BookingStore & { calls: CreateArgs[] } {
  const calls: CreateArgs[] = [];
  return {
    calls,
    policy: vi.fn(async () => null),
    quote: vi.fn(async () => null),
    create: vi.fn(async (a: CreateArgs) => { calls.push(a); return { ...created, replay: false }; }),
    ...over,
  };
}
const guest = { mode: "guest" as const, guestToken: "guest-token" };
const customer = { mode: "customer" as const, authUserId: U(5) };

describe("checkout create", () => {
  it("creates with 201, encrypts every contact field and binds the guest grant", async () => {
    const s = store();
    const out = await createBookingService(s, keys).create(guest, body, KEY);
    expect(out.status).toBe(201);
    expect(out.body).toEqual(created);
    const a = s.calls[0];
    expect(JSON.stringify(a)).not.toMatch(/Demo Guest|Example|8801000000000|Demo address/i);
    expect(open(keys, "booking-contact:email", a.contact.email)).toBe("Guest@example.invalid");
    expect(() => open(keys, "booking-contact:name", a.contact.email)).toThrow();
    expect(a.grantDigest).toBe(tokenDigest("guest-token"));
    expect(a.contactEmailHmac).toBe(destinationHmac(keys, "Guest@example.invalid"));
    expect(a.authUserId).toBeNull();
  });
  it("answers 200 on a replay and never passes a client price, owner or role", async () => {
    const s = store({ create: async () => ({ ...created, replay: true }) });
    expect((await createBookingService(s, keys).create(customer, body, KEY)).status).toBe(200);
    const svc = createBookingService(store(), keys);
    for (const extra of [{ totalMinor: "1" }, { customerId: U(6) }, { role: "admin" }]) {
      expect((await svc.create(customer, { ...body, ...extra }, KEY)).code).toBe("INVALID_INPUT");
    }
  });
  it("requires terms, a valid key and bounded fields", async () => {
    const svc = createBookingService(store(), keys);
    expect((await svc.create(customer, { ...body, acceptedTerms: false }, KEY)).code).toBe("INVALID_INPUT");
    expect((await svc.create(customer, body, null)).code).toBe("INVALID_INPUT");
    expect((await svc.create(customer, body, "short")).code).toBe("INVALID_INPUT");
    expect((await svc.create(customer, { ...body, eventType: "x".repeat(51) }, KEY)).code).toBe("INVALID_INPUT");
  });
  it("uses a keyed, order-independent fingerprint", () => {
    const reordered = { ...body, contact: { address: body.contact.address, phone: body.contact.phone, email: body.contact.email, name: body.contact.name } };
    expect(requestFingerprint(keys, reordered)).toBe(requestFingerprint(keys, body));
    expect(requestFingerprint(keys, { ...body, guestCount: 121 })).not.toBe(requestFingerprint(keys, body));
  });
  it("maps database refusals", async () => {
    const cases: [string, number, string][] = [
      ["WB409", 409, "DATE_UNAVAILABLE"], ["WB410", 409, "QUOTE_CHANGED"], ["WB411", 409, "POLICY_CHANGED"],
      ["WB412", 409, "IDEMPOTENCY_CONFLICT"], ["WB423", 422, "CITY_UNSUPPORTED"], ["WB402", 401, "GUEST_PROOF_REQUIRED"],
      ["WB401", 401, "AUTH_REQUIRED"], ["42501", 403, "FORBIDDEN"], ["P0002", 404, "NOT_FOUND"],
    ];
    for (const [state, status, code] of cases) {
      const svc = createBookingService(store({ create: async () => { throw new BookingDbError(state); } }), keys);
      expect(await svc.create(customer, body, KEY)).toEqual({ status, code });
    }
  });
});

describe("quote and policy", () => {
  it("validates the quote request and 404s an ineligible offer", async () => {
    const svc = createBookingService(store(), keys);
    expect((await svc.quote({ offerId: U(1), eventDate: "2027-02-10" })).code).toBe("INVALID_INPUT");
    expect((await svc.quote({ offerId: U(1), eventDate: "2027-02-10", eventCityId: U(2) })).code).toBe("NOT_FOUND");
  });
  it("fails closed without a current policy", async () => {
    expect((await createBookingService(store(), keys).policy()).code).toBe("SERVICE_UNAVAILABLE");
  });
});
