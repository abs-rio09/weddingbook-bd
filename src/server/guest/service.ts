import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  codeHmac, csrfToken, destinationHmac, generateCode, ipHmac, newToken, normalizeEmail, rateScopeDigest, seal,
  tokenDigest, type GuestKeys,
} from "@/server/guest/crypto";

/**
 * Guest verification use cases (API-11, 12, 13, 66). The database routines own
 * rate limits, attempt counters and single-use consumption; this layer owns
 * secrets, cookies and the HTTP-shaped outcome.
 */
export type StartArgs = {
  challengeId: string; purpose: "checkout" | "track" | "step_up"; destinationHmac: string | null;
  rateScopeDigest: string | null; contactCiphertext: string | null; keyVersion: number; codeHmac: string;
  preSessionDigest: string; ipHmac: string; payloadCiphertext: string; reference: string | null; grantDigest: string | null;
};
export type StartResult =
  | { rateLimited: true; retryAfter: number }
  | { challengeId: string; expiresIn: number; resendAfterSeconds: number; codeLength: 8 };
export type VerifyResult =
  | { ok: false }
  | { ok: true; scope: "checkout" | "booking"; expiresAt: string; bookingId?: string; stepUp?: boolean };
export type SessionResult = { scope: "checkout"; expiresAt: string } | { scope: "booking"; expiresAt: string; bookingId: string };

export class GuestProofRequired extends Error {}

export interface GuestStore {
  start(args: StartArgs): Promise<StartResult>;
  verify(challengeId: string, codeHmac: string, preSessionDigest: string, newGrantDigest: string, currentGrantDigest: string | null): Promise<VerifyResult>;
  session(grantDigest: string): Promise<SessionResult | null>;
  logout(grantDigest: string): Promise<void>;
}

export type GuestContext = { preToken: string | null; guestToken: string | null; ip: string };
export type CookieChange = { name: "__Host-wb_pre" | "__Host-wb_guest"; value: string; maxAge: number };
export type GuestOutcome = {
  status: number; body?: unknown; code?: string; retryAfter?: number; cookies?: CookieChange[];
};

const email = z.email().max(254);
const startBody = z.discriminatedUnion("purpose", [
  z.strictObject({ purpose: z.literal("checkout"), email }),
  z.strictObject({ purpose: z.literal("track"), email, reference: z.string().trim().min(1).max(64) }),
  z.strictObject({ purpose: z.literal("step_up") }),
]);
const verifyBody = z.strictObject({ code: z.string().regex(/^[0-9]{8}$/) });

const fail = (status: number, code: string): GuestOutcome => ({ status, code });
export const PRE_COOKIE = "__Host-wb_pre";
export const GUEST_COOKIE = "__Host-wb_guest";
const PRE_MAX_AGE = 2 * 60 * 60;

export function createGuestService(store: GuestStore, keys: GuestKeys, deliver: { from: string }) {
  return {
    /** API-11: generic 202 for real and decoy; 429 with Retry-After when throttled. */
    async start(input: unknown, ctx: GuestContext): Promise<GuestOutcome> {
      if (!ctx.preToken) return fail(403, "CSRF_INVALID");
      const parsed = startBody.safeParse(input);
      if (!parsed.success) return fail(400, "INVALID_INPUT");
      const body = parsed.data;
      const challengeId = randomUUID();
      const preDigest = tokenDigest(ctx.preToken);
      const code = generateCode();

      let destination: string | null = null;
      let scope: string | null = null;
      let contact: string | null = null;
      let reference: string | null = null;
      let grantDigest: string | null = null;
      let to: string | null = null;
      if (body.purpose === "step_up") {
        if (!ctx.guestToken) return fail(401, "GUEST_PROOF_REQUIRED");
        grantDigest = tokenDigest(ctx.guestToken);
      } else {
        to = normalizeEmail(body.email);
        destination = destinationHmac(keys, to);
        reference = body.purpose === "track" ? body.reference.toUpperCase() : null;
        scope = rateScopeDigest(body.purpose, destination, reference ?? "");
        contact = seal(keys, "guest-contact", to).ciphertext;
      }
      // The delivery worker reads the destination from the challenge row, so step-up
      // never needs the address here; the payload carries only the code.
      const payload = seal(keys, "guest-otp", JSON.stringify({ code, purpose: body.purpose, from: deliver.from }));
      try {
        const result = await store.start({
          challengeId, purpose: body.purpose, destinationHmac: destination, rateScopeDigest: scope,
          contactCiphertext: contact, keyVersion: payload.keyVersion, codeHmac: codeHmac(keys, challengeId, preDigest, code),
          preSessionDigest: preDigest, ipHmac: ipHmac(keys, ctx.ip), payloadCiphertext: payload.ciphertext,
          reference, grantDigest,
        });
        if ("rateLimited" in result) return { status: 429, code: "RATE_LIMITED", retryAfter: result.retryAfter };
        return { status: 202, body: result };
      } catch (error) {
        if (error instanceof GuestProofRequired) return fail(401, "GUEST_PROOF_REQUIRED");
        throw error;
      }
    },

    /** API-12: consume once, rotate grant and pre-session, return a separate CSRF token. */
    async verify(challengeId: string, input: unknown, ctx: GuestContext): Promise<GuestOutcome> {
      if (!ctx.preToken) return fail(403, "CSRF_INVALID");
      if (!z.uuid().safeParse(challengeId).success) return fail(400, "INVALID_PROOF");
      const parsed = verifyBody.safeParse(input);
      if (!parsed.success) return fail(400, "INVALID_INPUT");
      const preDigest = tokenDigest(ctx.preToken);
      const newGrant = newToken();
      const current = ctx.guestToken ? tokenDigest(ctx.guestToken) : null;
      const result = await store.verify(
        challengeId, codeHmac(keys, challengeId, preDigest, parsed.data.code), preDigest, tokenDigest(newGrant), current,
      );
      if (!result.ok) return fail(400, "INVALID_PROOF");

      const grantToken = result.stepUp ? ctx.guestToken! : newGrant;
      const ttl = Math.max(1, Math.floor((Date.parse(result.expiresAt) - Date.now()) / 1000));
      const cookies: CookieChange[] = [
        { name: GUEST_COOKIE, value: grantToken, maxAge: ttl },
        { name: PRE_COOKIE, value: newToken(), maxAge: PRE_MAX_AGE }, // fixation defence
      ];
      const csrf = csrfToken(keys, "guest", tokenDigest(grantToken));
      const body = result.scope === "checkout"
        ? { scope: "checkout", expiresAt: result.expiresAt, csrfToken: csrf }
        : { scope: "booking", expiresAt: result.expiresAt, bookingId: result.bookingId, csrfToken: csrf };
      return { status: 200, body, cookies };
    },

    /** API-66: own grant only. */
    async session(ctx: GuestContext): Promise<GuestOutcome> {
      if (!ctx.guestToken) return fail(401, "GUEST_PROOF_REQUIRED");
      const session = await store.session(tokenDigest(ctx.guestToken));
      return session ? { status: 200, body: session } : fail(401, "GUEST_PROOF_REQUIRED");
    },

    /** API-13: revoke and clear; idempotent. */
    async logout(ctx: GuestContext): Promise<GuestOutcome> {
      if (ctx.guestToken) await store.logout(tokenDigest(ctx.guestToken));
      return { status: 204, cookies: [{ name: GUEST_COOKIE, value: "", maxAge: 0 }] };
    },
  };
}

export type GuestService = ReturnType<typeof createGuestService>;
