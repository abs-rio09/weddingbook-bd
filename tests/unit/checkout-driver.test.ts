import { describe, expect, it, vi } from "vitest";
import { liveDriver, mockDriver, safeRedirect } from "@/lib/booking/checkout-driver";
import { findMockCheckout } from "@/lib/catalog/mock-checkout";
import { mockWorkerDetail } from "@/lib/mocks/catalog";

const ORIGIN = "http://127.0.0.1:3100";
const config = { preCsrf: "pre-token", eventCityId: "11111111-1111-4111-8111-111111111111", offerId: "22222222-2222-4222-8222-222222222222" };
const BOOKING = "33333333-3333-4333-8333-333333333333";
const input = { date: "2027-03-01", eventType: "wedding", name: " Demo Guest ", email: "guest@example.invalid", phone: "01712345678", address: "Dhaka", notes: "" };

type Reply = { status: number; body?: unknown };
function fakeFetch(replies: Record<string, Reply[]>) {
  const calls: Array<{ path: string; headers: Record<string, string>; body: unknown }> = [];
  const fetcher = vi.fn(async (path: string, init: RequestInit) => {
    calls.push({ path, headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) });
    const reply = replies[path]?.shift() ?? { status: 500 };
    return new Response(reply.body === undefined ? "" : JSON.stringify(reply.body), { status: reply.status });
  });
  return { fetcher: fetcher as unknown as typeof fetch, calls };
}
const quote = { data: { available: true, offerVersion: 3, policyId: "44444444-4444-4444-8444-444444444444", totalMinor: "900000", advanceMinor: "270000", balanceMinor: "630000" } };

describe("checkout driver (B06-08)", () => {
  it("runs quote → challenge → verify → booking → payment with the right CSRF tokens", async () => {
    const { fetcher, calls } = fakeFetch({
      "/api/v1/checkout/quote": [{ status: 200, body: quote }],
      "/api/v1/guest/challenges": [{ status: 202, body: { data: { challengeId: "c-1" } } }],
      "/api/v1/guest/challenges/c-1/verify": [{ status: 200, body: { data: { scope: "checkout", csrfToken: "guest-token" } } }],
      "/api/v1/bookings": [{ status: 201, body: { data: { id: BOOKING, reference: "WB-ABC" } } }],
      [`/api/v1/bookings/${BOOKING}/payment-attempts`]: [{ status: 200, body: { data: { hostedCheckoutUrl: `${ORIGIN}/api/v1/payments/fake/checkout/t1` } } }],
    });
    const d = liveDriver(config, ORIGIN, fetcher);
    expect(await d.quote(input)).toEqual({ ok: true, value: { totalMinor: "900000", advanceMinor: "270000", balanceMinor: "630000" } });
    expect((await d.start(input.email)).ok).toBe(true);
    expect((await d.verify("12345678")).ok).toBe(true);
    expect(await d.book(input)).toEqual({ ok: true, value: { reference: "WB-ABC", redirect: `${ORIGIN}/api/v1/payments/fake/checkout/t1` } });

    expect(calls.slice(0, 3).map((c) => c.headers["X-CSRF-Token"])).toEqual(["pre-token", "pre-token", "pre-token"]);
    const [book, pay] = calls.slice(3);
    expect(book.headers).toMatchObject({ "X-CSRF-Token": "guest-token", "X-WB-Actor-Mode": "guest" });
    expect(book.headers["Idempotency-Key"]).toMatch(/^[A-Za-z0-9._-]{16,128}$/);
    expect(book.body).toEqual({
      offerId: config.offerId, offerVersion: 3, eventDate: "2027-03-01", eventCityId: config.eventCityId, eventType: "wedding",
      policyId: quote.data.policyId, acceptedTerms: true,
      contact: { name: "Demo Guest", email: input.email, phone: "01712345678", address: "Dhaka" },
    });
    expect(pay.headers).toMatchObject({ "X-CSRF-Token": "guest-token", "X-WB-Actor-Mode": "guest" });
    expect(pay.headers["Idempotency-Key"]).not.toBe(book.headers["Idempotency-Key"]);
  });

  it("maps API errors and never books without a verified session", async () => {
    const { fetcher } = fakeFetch({
      "/api/v1/checkout/quote": [{ status: 200, body: { data: { ...quote.data, available: false } } }, { status: 403, body: { error: { code: "CSRF_INVALID" } } }],
      "/api/v1/guest/challenges": [{ status: 429, body: { error: { code: "RATE_LIMITED" } } }],
    });
    const d = liveDriver(config, ORIGIN, fetcher);
    expect(await d.quote(input)).toEqual({ ok: false, error: "date_unavailable" });
    expect(await d.quote(input)).toEqual({ ok: false, error: "expired_session" });
    expect(await d.start(input.email)).toEqual({ ok: false, error: "rate_limited" });
    expect(await d.verify("12345678")).toEqual({ ok: false, error: "expired_session" });
    expect(await d.book(input)).toEqual({ ok: false, error: "expired_session" });
  });

  it("reuses the booking on retry and drops untrusted checkout URLs", async () => {
    const { fetcher, calls } = fakeFetch({
      "/api/v1/checkout/quote": [{ status: 200, body: quote }],
      "/api/v1/guest/challenges": [{ status: 202, body: { data: { challengeId: "c-1" } } }],
      "/api/v1/guest/challenges/c-1/verify": [{ status: 400, body: { error: { code: "INVALID_PROOF" } } }, { status: 200, body: { data: { csrfToken: "g" } } }],
      "/api/v1/bookings": [{ status: 201, body: { data: { id: BOOKING, reference: "WB-ABC" } } }],
      [`/api/v1/bookings/${BOOKING}/payment-attempts`]: [
        { status: 200, body: { data: { hostedCheckoutUrl: "https://evil.example/pay" } } }, { status: 202, body: { data: {} } },
      ],
    });
    const d = liveDriver(config, ORIGIN, fetcher);
    await d.quote(input);
    await d.start(input.email);
    expect(await d.verify("00000000")).toEqual({ ok: false, error: "invalid_code" });
    await d.verify("12345678");
    expect(await d.book(input)).toEqual({ ok: true, value: { reference: "WB-ABC", redirect: null } });
    expect(await d.book(input)).toEqual({ ok: true, value: { reference: "WB-ABC", redirect: null } });
    expect(calls.filter((c) => c.path === "/api/v1/bookings")).toHaveLength(1);
  });

  it("allows only same-origin or the sandbox host as redirect", () => {
    expect(safeRedirect("/api/v1/payments/fake/checkout/x", ORIGIN)).toBe(`${ORIGIN}/api/v1/payments/fake/checkout/x`);
    expect(safeRedirect("https://sandbox.sslcommerz.com/gwprocess/v4/x", ORIGIN)).toBe("https://sandbox.sslcommerz.com/gwprocess/v4/x");
    expect(safeRedirect("https://securepay.sslcommerz.com/x", ORIGIN)).toBeNull();
    expect(safeRedirect("javascript:alert(1)", ORIGIN)).toBeNull();
    expect(safeRedirect(42, ORIGIN)).toBeNull();
  });

  it("keeps the mock driver fictional", async () => {
    const d = mockDriver(findMockCheckout(mockWorkerDetail.offers[0].id)!);
    expect(d.live).toBe(false);
    expect(await d.verify("000000")).toEqual({ ok: false, error: "invalid_code" });
    expect((await d.book(input)).ok && (await d.book(input))).toMatchObject({ value: { redirect: null } });
  });
});
