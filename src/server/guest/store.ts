import { z } from "zod";
import type { SqlExecutor } from "@/server/catalog/repository";
import { GuestProofRequired, type GuestStore } from "@/server/guest/service";

const iso = z.string().transform((s) => new Date(s).toISOString());
const startResult = z.union([
  z.strictObject({ rateLimited: z.literal(true), retryAfter: z.number().int().positive() }),
  z.strictObject({
    challengeId: z.uuid(), expiresIn: z.number().int().min(1).max(600),
    resendAfterSeconds: z.number().int().min(0).max(600), codeLength: z.literal(8),
  }),
]);
const verifyResult = z.union([
  z.strictObject({ ok: z.literal(false) }),
  z.strictObject({
    ok: z.literal(true), scope: z.enum(["checkout", "booking"]), expiresAt: iso,
    bookingId: z.uuid().optional(), stepUp: z.literal(true).optional(),
  }),
]);
const sessionResult = z.union([
  z.strictObject({ scope: z.literal("checkout"), expiresAt: iso }),
  z.strictObject({ scope: z.literal("booking"), expiresAt: iso, bookingId: z.uuid() }),
]);

/** Routines from migration 000900: app_mutate for writes, app_read for the session read. */
export function sqlGuestStore(read: SqlExecutor, mutate: SqlExecutor): GuestStore {
  return {
    async start(a) {
      try {
        const { rows } = await mutate(
          "select app_api.guest_start_challenge($1::uuid, $2, $3, $4, $5, $6::int, $7, $8, $9, $10, $11, $12) as result",
          [a.challengeId, a.purpose, a.destinationHmac, a.rateScopeDigest, a.contactCiphertext, a.keyVersion,
            a.codeHmac, a.preSessionDigest, a.ipHmac, a.payloadCiphertext, a.reference, a.grantDigest],
        );
        return startResult.parse(rows[0]?.result);
      } catch (error) {
        if ((error as { code?: string }).code === "28000") throw new GuestProofRequired();
        throw error;
      }
    },
    async verify(id, code, pre, next, current) {
      const { rows } = await mutate(
        "select app_api.guest_verify_challenge($1::uuid, $2, $3, $4, $5) as result", [id, code, pre, next, current],
      );
      return verifyResult.parse(rows[0]?.result);
    },
    async session(digest) {
      const { rows } = await read("select app_api.guest_session($1) as result", [digest]);
      const r = rows[0]?.result;
      return r ? sessionResult.parse(r) : null;
    },
    async logout(digest) {
      await mutate("select app_api.guest_logout($1) as result", [digest]);
    },
  };
}
