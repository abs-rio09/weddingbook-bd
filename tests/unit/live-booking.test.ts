import { describe, expect, it, vi } from "vitest";
import { bookingCanceller, liveTracker, startPayment } from "@/lib/booking/live-booking";

const ORIGIN = "http://127.0.0.1:3100";
const ID = "33333333-3333-4333-8333-333333333333";
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe("live booking helpers (B06-08)", () => {
  it("starts a guest payment with guest CSRF, actor mode and a fresh key, and filters the redirect", async () => {
    const fetcher = vi.fn(async () => reply(200, { data: { hostedCheckoutUrl: "/api/v1/payments/fake/checkout/t" } }));
    expect(await startPayment(ID, { mode: "guest", csrf: "g" }, ORIGIN, fetcher as unknown as typeof fetch))
      .toEqual({ ok: true, redirect: `${ORIGIN}/api/v1/payments/fake/checkout/t` });
    const [path, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe(`/api/v1/bookings/${ID}/payment-attempts`);
    expect(init.headers).toMatchObject({ "X-CSRF-Token": "g", "X-WB-Actor-Mode": "guest" });
    const evil = vi.fn(async () => reply(200, { data: { hostedCheckoutUrl: "https://evil.example/" } }));
    expect(await startPayment(ID, { mode: "guest", csrf: "g" }, ORIGIN, evil as unknown as typeof fetch)).toEqual({ ok: true, redirect: null });
    for (const [code, error] of [["GUEST_PROOF_REQUIRED", "expired_session"], ["PAYMENT_UNRESOLVED", "invalid_state"], ["X", "unavailable"]]) {
      const f = vi.fn(async () => reply(409, { error: { code } }));
      expect(await startPayment(ID, { mode: "guest", csrf: "g" }, ORIGIN, f as unknown as typeof fetch)).toEqual({ ok: false, error });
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

describe("booking cancellation client (API-18)", () => {
  type Reply = { status: number; body?: unknown };
  function fake(replies: Record<string, Reply[]>) {
    const calls: Array<{ path: string; headers: Record<string, string>; body: unknown }> = [];
    const fetcher = vi.fn(async (path: string, init: RequestInit) => {
      calls.push({ path, headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) });
      const r = replies[path]?.shift() ?? { status: 500 };
      return new Response(r.body === undefined ? "" : JSON.stringify(r.body), { status: r.status });
    });
    return { fetcher: fetcher as unknown as typeof fetch, calls };
  }
  const cancelPath = `/api/v1/bookings/${ID}/cancel`;

  it("lets a customer cancel directly with one idempotency key", async () => {
    const { fetcher, calls } = fake({ [cancelPath]: [{ status: 503 }, { status: 200, body: { data: { bookingId: ID, status: "cancellation_requested" } } }] });
    const c = bookingCanceller(ID, { mode: "customer" }, null, fetcher);
    expect(c.needsCode).toBe(false);
    expect(await c.cancel(" changed plans ")).toEqual({ ok: false, error: "unavailable" });
    expect(await c.cancel(" changed plans ")).toEqual({ ok: true, value: "cancellation_requested" });
    expect(calls[0].headers).toMatchObject({ "X-WB-Actor-Mode": "customer" });
    expect(calls[0].headers["X-CSRF-Token"]).toBeUndefined();
    expect(calls[0].body).toEqual({ reason: "changed plans" });
    expect(calls[1].headers["Idempotency-Key"]).toBe(calls[0].headers["Idempotency-Key"]);
  });

  it("makes a guest step up first and then uses the fresh guest CSRF token", async () => {
    const { fetcher, calls } = fake({
      "/api/v1/guest/challenges": [{ status: 202, body: { data: { challengeId: "s-1" } } }],
      "/api/v1/guest/challenges/s-1/verify": [{ status: 400, body: { error: { code: "INVALID_PROOF" } } }, { status: 200, body: { data: { scope: "booking", bookingId: ID, csrfToken: "fresh" } } }],
      [cancelPath]: [{ status: 200, body: { data: { bookingId: ID, status: "cancelled" } } }],
    });
    const c = bookingCanceller(ID, { mode: "guest", csrf: "old" }, "pre", fetcher);
    expect(c.needsCode).toBe(true);
    expect(await c.requestCode()).toEqual({ ok: true, value: null });
    expect(calls[0].body).toEqual({ purpose: "step_up" });
    expect(calls[0].headers["X-CSRF-Token"]).toBe("pre");
    expect(await c.verify("00000000")).toEqual({ ok: false, error: "invalid_code" });
    expect(await c.verify("12345678")).toEqual({ ok: true, value: null });
    expect(await c.cancel("illness")).toEqual({ ok: true, value: "cancelled" });
    expect(calls.at(-1)!.headers).toMatchObject({ "X-WB-Actor-Mode": "guest", "X-CSRF-Token": "fresh" });
  });

  it("maps step-up, state and session errors", async () => {
    const { fetcher } = fake({ [cancelPath]: [
      { status: 403, body: { error: { code: "STEP_UP_REQUIRED" } } },
      { status: 409, body: { error: { code: "INVALID_STATE" } } },
      { status: 401, body: { error: { code: "AUTH_REQUIRED" } } },
    ] });
    const c = bookingCanceller(ID, { mode: "guest", csrf: "g" }, null, fetcher);
    expect(await c.requestCode()).toEqual({ ok: false, error: "expired_session" });
    expect(await c.cancel("x")).toEqual({ ok: false, error: "step_up" });
    expect(await c.cancel("x")).toEqual({ ok: false, error: "invalid_state" });
    expect(await c.cancel("x")).toEqual({ ok: false, error: "expired_session" });
  });
});
