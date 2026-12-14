import { describe, expect, it, vi } from "vitest";
import { liveTracker, startGuestPayment } from "@/lib/booking/live-booking";

const ORIGIN = "http://127.0.0.1:3100";
const ID = "33333333-3333-4333-8333-333333333333";
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe("live booking helpers (B06-08)", () => {
  it("starts a guest payment with guest CSRF, actor mode and a fresh key, and filters the redirect", async () => {
    const fetcher = vi.fn(async () => reply(200, { data: { hostedCheckoutUrl: "/api/v1/payments/fake/checkout/t" } }));
    expect(await startGuestPayment(ID, "g", ORIGIN, fetcher as unknown as typeof fetch))
      .toEqual({ ok: true, redirect: `${ORIGIN}/api/v1/payments/fake/checkout/t` });
    const [path, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe(`/api/v1/bookings/${ID}/payment-attempts`);
    expect(init.headers).toMatchObject({ "X-CSRF-Token": "g", "X-WB-Actor-Mode": "guest" });
    const evil = vi.fn(async () => reply(200, { data: { hostedCheckoutUrl: "https://evil.example/" } }));
    expect(await startGuestPayment(ID, "g", ORIGIN, evil as unknown as typeof fetch)).toEqual({ ok: true, redirect: null });
    for (const [code, error] of [["GUEST_PROOF_REQUIRED", "expired_session"], ["PAYMENT_UNRESOLVED", "invalid_state"], ["X", "unavailable"]]) {
      const f = vi.fn(async () => reply(409, { error: { code } }));
      expect(await startGuestPayment(ID, "g", ORIGIN, f as unknown as typeof fetch)).toEqual({ ok: false, error });
    }
  });

  it("tracks through API-11 (track), API-12 and API-17 with generic errors", async () => {
    const calls: Array<[string, RequestInit]> = [];
    const queue: Response[] = [
      reply(202, { data: { challengeId: "c" } }),
      reply(400, { error: { code: "INVALID_PROOF" } }),
      reply(200, { data: { scope: "booking", bookingId: ID, csrfToken: "g" } }),
      reply(200, { data: { id: ID, reference: "WB-ABC" } }),
    ];
    const fetcher = vi.fn(async (path: string, init: RequestInit) => { calls.push([path, init]); return queue.shift()!; });
    const t = liveTracker("pre", fetcher as unknown as typeof fetch);
    expect(await t.verify("12345678")).toEqual({ ok: false, error: "expired_session" });
    expect(await t.request(" wb-abc ", " guest@example.invalid ")).toEqual({ ok: true, value: null });
    expect(JSON.parse(String(calls[0][1].body))).toEqual({ purpose: "track", email: "guest@example.invalid", reference: "WB-ABC" });
    expect(await t.verify("00000000")).toEqual({ ok: false, error: "invalid_code" });
    expect(await t.verify("12345678")).toMatchObject({ ok: true, value: { reference: "WB-ABC" } });
    expect(calls[3][0]).toBe(`/api/v1/bookings/${ID}`);
    expect(calls[3][1].headers).toEqual({ "X-WB-Actor-Mode": "guest" });
  });

  it("maps rate limits and stale pre-sessions", async () => {
    const limited = liveTracker("pre", (async () => reply(429, { error: { code: "RATE_LIMITED" } })) as unknown as typeof fetch);
    expect(await limited.request("WB-ABC", "a@example.invalid")).toEqual({ ok: false, error: "rate_limited" });
    const stale = liveTracker("pre", (async () => reply(403, { error: { code: "CSRF_INVALID" } })) as unknown as typeof fetch);
    expect(await stale.request("WB-ABC", "a@example.invalid")).toEqual({ ok: false, error: "expired_session" });
  });
});
