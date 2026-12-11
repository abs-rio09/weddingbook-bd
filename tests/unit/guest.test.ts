import { randomBytes } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  codeHmac, csrfMatches, csrfToken, destinationHmac, generateCode, loadGuestKeys, normalizeEmail, open, seal, tokenDigest,
} from "@/server/guest/crypto";
import { createGuestService, GUEST_COOKIE, PRE_COOKIE, type GuestStore, type StartArgs } from "@/server/guest/service";
import { openEnvelope, renderMessage } from "../../scripts/mail-capture.mjs";

const k = () => randomBytes(32).toString("base64url");
const keyset = `1:${k()}`;
const env = { WB_GUEST_OTP_HMAC_KEY: k(), WB_CONTACT_LOOKUP_HMAC_KEY: k(), WB_CSRF_KEY: k(), WB_DATA_KEYSET: keyset };
const keys = loadGuestKeys(env);
const BOOKING = "55555555-5555-4555-8555-555555555555";
const ctx = { preToken: "pre-token", guestToken: null, ip: "127.0.0.1" };

function fakeStore(over: Partial<GuestStore> = {}): GuestStore & { started: StartArgs[] } {
  const started: StartArgs[] = [];
  return {
    started,
    start: vi.fn(async (a: StartArgs) => {
      started.push(a);
      return { challengeId: a.challengeId, expiresIn: 600, resendAfterSeconds: 60, codeLength: 8 as const };
    }),
    verify: vi.fn(async () => ({ ok: false as const })),
    session: vi.fn(async () => null),
    logout: vi.fn(async () => undefined),
    ...over,
  };
}

describe("guest keys", () => {
  it("fails closed on missing, short or reused keys", () => {
    expect(() => loadGuestKeys({ ...env, WB_CSRF_KEY: "" })).toThrow(/WB_CSRF_KEY/);
    expect(() => loadGuestKeys({ ...env, WB_CSRF_KEY: "c2hvcnQ" })).toThrow(/256 bits/);
    expect(() => loadGuestKeys({ ...env, WB_CSRF_KEY: env.WB_GUEST_OTP_HMAC_KEY })).toThrow(/distinct/);
    expect(() => loadGuestKeys({ ...env, WB_DATA_KEYSET: "x:abc" })).toThrow(/version/);
  });
  it("encrypts with the newest key and still opens older envelopes", () => {
    const old = seal(keys, "guest-contact", "a@example.invalid");
    const rotated = loadGuestKeys({ ...env, WB_DATA_KEYSET: `${keyset},2:${k()}` });
    expect(seal(rotated, "c", "x").keyVersion).toBe(2);
    expect(open(rotated, "guest-contact", old.ciphertext)).toBe("a@example.invalid");
  });
  it("binds ciphertext to its context", () => {
    const { ciphertext } = seal(keys, "guest-contact", "a@example.invalid");
    expect(() => open(keys, "guest-otp", ciphertext)).toThrow();
  });
});

describe("guest proofs", () => {
  it("normalizes only trim and domain case", () => {
    expect(normalizeEmail("  First.Last+x@Example.INVALID ")).toBe("First.Last+x@example.invalid");
    expect(destinationHmac(keys, normalizeEmail("a@EXAMPLE.invalid"))).toBe(destinationHmac(keys, "a@example.invalid"));
  });
  it("generates 8-digit codes", () => {
    for (let i = 0; i < 50; i++) expect(generateCode()).toMatch(/^[0-9]{8}$/);
  });
  it("binds the code proof to challenge and pre-session", () => {
    const base = codeHmac(keys, "c1", "p1", "12345678");
    expect(codeHmac(keys, "c2", "p1", "12345678")).not.toBe(base);
    expect(codeHmac(keys, "c1", "p2", "12345678")).not.toBe(base);
    expect(base).not.toContain("12345678");
  });
  it("binds CSRF tokens to the session and its kind", () => {
    const t = csrfToken(keys, "pre", tokenDigest("s1"));
    expect(csrfMatches(keys, "pre", tokenDigest("s1"), t)).toBe(true);
    expect(csrfMatches(keys, "pre", tokenDigest("s2"), t)).toBe(false);
    expect(csrfMatches(keys, "guest", tokenDigest("s1"), t)).toBe(false);
    expect(csrfMatches(keys, "pre", tokenDigest("s1"), null)).toBe(false);
  });
});

describe("guest service", () => {
  it("starts checkout with only HMACs and ciphertext reaching the store", async () => {
    const store = fakeStore();
    const out = await createGuestService(store, keys, { from: "no-reply@example.invalid" })
      .start({ purpose: "checkout", email: "Guest@Example.invalid" }, ctx);
    expect(out.status).toBe(202);
    const sent = JSON.stringify(store.started[0]);
    expect(sent).not.toMatch(/Guest@|example\.invalid|pre-token|127\.0\.0\.1/i);
    expect(open(keys, "guest-contact", store.started[0].contactCiphertext!)).toBe("Guest@example.invalid");
  });
  it("rejects unknown fields, missing pre-session and step-up without a grant", async () => {
    const svc = createGuestService(fakeStore(), keys, { from: "x@example.invalid" });
    expect((await svc.start({ purpose: "checkout", email: "a@example.invalid", role: "admin" }, ctx)).code).toBe("INVALID_INPUT");
    expect((await svc.start({ purpose: "checkout", email: "a@example.invalid" }, { ...ctx, preToken: null })).code).toBe("CSRF_INVALID");
    expect((await svc.start({ purpose: "step_up" }, ctx)).code).toBe("GUEST_PROOF_REQUIRED");
  });
  it("maps throttling to 429 with Retry-After", async () => {
    const svc = createGuestService(fakeStore({ start: async () => ({ rateLimited: true, retryAfter: 42 }) }), keys, { from: "x" });
    expect(await svc.start({ purpose: "checkout", email: "a@example.invalid" }, ctx)).toMatchObject({ status: 429, retryAfter: 42 });
  });
  it("returns a generic proof failure and sets no cookie on a wrong code", async () => {
    const svc = createGuestService(fakeStore(), keys, { from: "x" });
    const out = await svc.verify("44444444-4444-4444-8444-444444444444", { code: "00000000" }, ctx);
    expect(out).toEqual({ status: 400, code: "INVALID_PROOF" });
    expect((await svc.verify("not-a-uuid", { code: "00000000" }, ctx)).code).toBe("INVALID_PROOF");
    expect((await svc.verify("44444444-4444-4444-8444-444444444444", { code: "1234" }, ctx)).code).toBe("INVALID_INPUT");
  });
  it("on success rotates pre-session, sets the guest cookie and returns a guest-bound CSRF token", async () => {
    const expiresAt = new Date(Date.now() + 3600_000).toISOString();
    const store = fakeStore({ verify: async () => ({ ok: true, scope: "booking", expiresAt, bookingId: BOOKING }) });
    const out = await createGuestService(store, keys, { from: "x" })
      .verify("44444444-4444-4444-8444-444444444444", { code: "12345678" }, ctx);
    expect(out.status).toBe(200);
    const guest = out.cookies!.find((c) => c.name === GUEST_COOKIE)!;
    const pre = out.cookies!.find((c) => c.name === PRE_COOKIE)!;
    expect(pre.value).not.toBe(ctx.preToken);
    expect(guest.maxAge).toBeGreaterThan(3500);
    const body = out.body as { csrfToken: string; bookingId: string };
    expect(body.bookingId).toBe(BOOKING);
    expect(csrfMatches(keys, "guest", tokenDigest(guest.value), body.csrfToken)).toBe(true);
  });
  it("session needs a live grant; logout clears the cookie", async () => {
    const svc = createGuestService(fakeStore(), keys, { from: "x" });
    expect((await svc.session(ctx)).code).toBe("GUEST_PROOF_REQUIRED");
    expect((await svc.session({ ...ctx, guestToken: "gone" })).code).toBe("GUEST_PROOF_REQUIRED");
    const out = await svc.logout({ ...ctx, guestToken: "t" });
    expect(out.cookies).toEqual([{ name: GUEST_COOKIE, value: "", maxAge: 0 }]);
  });
});

describe("local mail capture", () => {
  it("opens envelopes sealed by the server", () => {
    const row = {
      id: "m1",
      contactCiphertext: seal(keys, "guest-contact", "guest@example.invalid").ciphertext,
      payloadCiphertext: seal(keys, "guest-otp", JSON.stringify({ code: "12345678", purpose: "checkout", from: "f@example.invalid" })).ciphertext,
    };
    expect(openEnvelope(keyset, "guest-contact", row.contactCiphertext)).toBe("guest@example.invalid");
    expect(renderMessage(keyset, row)).toMatchObject({ to: "guest@example.invalid", text: expect.stringContaining("12345678") });
  });
});
