import { createHash } from "node:crypto";
import { z } from "zod";
import { authorize, resolveActor, landingPath, type AccountLookup, type AccountRecord, type VerifiedClaims } from "@/server/auth/actor";

/**
 * Auth use cases behind API-06..10 and API-70..74. Provider calls (Supabase Auth)
 * and DB routines are injected so the rules are unit-testable without a server.
 * Every result is a status + body; routes only translate them to HTTP.
 */
export type ProviderResult<T = unknown> = { data: T | null; error: { message: string; code?: string } | null };

export interface AuthProvider {
  getClaims(): Promise<VerifiedClaims | null>;
  signUp(email: string, password: string, displayName: string, redirectTo: string): Promise<ProviderResult>;
  signIn(email: string, password: string): Promise<ProviderResult>;
  signOut(): Promise<ProviderResult>;
  resetRequest(email: string, redirectTo: string): Promise<ProviderResult>;
  updatePassword(newPassword: string): Promise<ProviderResult>;
  displayName(): Promise<string | null>;
  listFactors(): Promise<ProviderResult<{ id: string; status: string; factorType: string; friendlyName?: string }[]>>;
  enrollTotp(friendlyName?: string): Promise<ProviderResult<{ id: string; qrCode: string; secret: string; uri: string }>>;
  challenge(factorId: string): Promise<ProviderResult<{ id: string; expiresAt: number }>>;
  verify(factorId: string, challengeId: string, code: string): Promise<ProviderResult>;
}

export interface IdentityStore {
  lookup: AccountLookup;
  registerCustomer(authUserId: string, displayName: string): Promise<AccountRecord & { created: boolean }>;
  acceptWorkerInvite(authUserId: string, nonceDigest: string): Promise<AccountRecord>;
}

export type Outcome = { status: number; body?: unknown; code?: string };

const email = z.email().max(254);
const password = z.string().min(10).max(128);
const fail = (status: number, code: string): Outcome => ({ status, code });
const ACCEPTED: Outcome = { status: 202, body: { accepted: true } };

function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> | null {
  const r = schema.safeParse(input);
  return r.success ? r.data : null;
}

export function createAuthService(provider: AuthProvider, store: IdentityStore, appOrigin: string) {
  async function currentActor() {
    return resolveActor(await provider.getClaims(), store.lookup);
  }

  return {
    /** API-06: customer-only signup; generic accepted whatever the provider says (no enumeration). */
    async signup(input: unknown): Promise<Outcome> {
      const body = parse(z.strictObject({ email, password, displayName: z.string().trim().min(1).max(100) }), input);
      if (!body) return fail(400, "INVALID_INPUT");
      await provider.signUp(body.email, body.password, body.displayName, `${appOrigin}/auth/confirmed`);
      return ACCEPTED;
    },

    /** API-07: password login, then live account lookup; confirmed new users become customers. */
    async login(input: unknown): Promise<Outcome> {
      const body = parse(z.strictObject({ email, password: z.string().min(1).max(128) }), input);
      if (!body) return fail(400, "INVALID_INPUT");
      const { error } = await provider.signIn(body.email, body.password);
      if (error) return fail(401, "AUTH_REQUIRED");
      const claims = await provider.getClaims();
      if (!claims) return fail(401, "AUTH_REQUIRED");
      let actor = await resolveActor(claims, store.lookup);
      if (!actor) {
        // First login after email confirmation: create the customer account (never another role).
        await store.registerCustomer(claims.sub, (await provider.displayName()) ?? "Customer");
        actor = await resolveActor(claims, store.lookup);
      }
      if (!actor || actor.status !== "active") {
        await provider.signOut();
        return fail(403, "FORBIDDEN");
      }
      return { status: 200, body: { role: actor.role, aal: actor.aal, next: landingPath(actor) } };
    },

    /** API-08 */
    async logout(): Promise<Outcome> {
      await provider.signOut();
      return { status: 204 };
    },

    /** API-09: always generic. */
    async resetRequest(input: unknown): Promise<Outcome> {
      const body = parse(z.strictObject({ email }), input);
      if (!body) return fail(400, "INVALID_INPUT");
      await provider.resetRequest(body.email, `${appOrigin}/auth/reset`);
      return ACCEPTED;
    },

    /** API-10: requires the provider's verified recovery session. */
    async resetComplete(input: unknown): Promise<Outcome> {
      const body = parse(z.strictObject({ newPassword: password }), input);
      if (!body) return fail(400, "INVALID_INPUT");
      if (!(await provider.getClaims())) return fail(401, "AUTH_REQUIRED");
      const { error } = await provider.updatePassword(body.newPassword);
      if (error) return fail(400, "INVALID_PROOF");
      await provider.signOut();
      return { status: 200, body: { updated: true } };
    },

    /** API-70: bind the exact provider identity to the outstanding invite (nonce digest), then set password. */
    async acceptInvite(input: unknown): Promise<Outcome> {
      const body = parse(z.strictObject({ inviteToken: z.string().min(16).max(256), newPassword: password }), input);
      if (!body) return fail(400, "INVALID_INPUT");
      const claims = await provider.getClaims();
      if (!claims) return fail(401, "AUTH_REQUIRED");
      const digest = createHash("sha256").update(body.inviteToken).digest("hex");
      try {
        await store.acceptWorkerInvite(claims.sub, digest);
      } catch {
        return fail(400, "INVALID_PROOF");
      }
      const { error } = await provider.updatePassword(body.newPassword);
      if (error) return fail(400, "INVALID_INPUT");
      return { status: 200, body: { role: "worker", next: "/worker/dashboard" } };
    },

    /** API-71: staff only; never returns TOTP secrets. */
    async mfaStatus(): Promise<Outcome> {
      const actor = await currentActor();
      if (!actor) return fail(401, "AUTH_REQUIRED");
      if (actor.role === "customer" || actor.status !== "active") return fail(403, "FORBIDDEN");
      const { data } = await provider.listFactors();
      const factors = (data ?? [])
        .filter((f) => f.factorType === "totp")
        .map((f) => ({ id: f.id, status: f.status, friendlyName: f.friendlyName ?? null }));
      const verified = factors.some((f) => f.status === "verified");
      const nextAction = actor.aal === "aal2" ? "none" : verified ? "challenge" : "enroll";
      return { status: 200, body: { aal: actor.aal, factors, nextAction } };
    },

    /** API-72: AAL1 only when no verified factor exists yet; otherwise fresh AAL2. */
    async mfaEnroll(input: unknown): Promise<Outcome> {
      const body = parse(z.strictObject({ friendlyName: z.string().trim().min(1).max(50).optional() }), input ?? {});
      if (!body) return fail(400, "INVALID_INPUT");
      const actor = await currentActor();
      if (!actor) return fail(401, "AUTH_REQUIRED");
      if (actor.role === "customer" || actor.status !== "active") return fail(403, "FORBIDDEN");
      const { data: factors } = await provider.listFactors();
      const hasVerified = (factors ?? []).some((f) => f.factorType === "totp" && f.status === "verified");
      if (hasVerified && actor.aal !== "aal2") return fail(403, "RECENT_MFA_REQUIRED");
      const { data, error } = await provider.enrollTotp(body.friendlyName);
      if (error || !data) return fail(400, "INVALID_STATE");
      return { status: 200, body: { factorId: data.id, qrCode: data.qrCode, secret: data.secret, uri: data.uri } };
    },

    /** API-73 */
    async mfaChallenge(input: unknown): Promise<Outcome> {
      const body = parse(z.strictObject({ factorId: z.uuid() }), input);
      if (!body) return fail(400, "INVALID_INPUT");
      const actor = await currentActor();
      if (!actor) return fail(401, "AUTH_REQUIRED");
      if (actor.role === "customer" || actor.status !== "active") return fail(403, "FORBIDDEN");
      const { data, error } = await provider.challenge(body.factorId);
      if (error || !data) return fail(400, "INVALID_PROOF");
      return { status: 200, body: { challengeId: data.id, expiresAt: new Date(data.expiresAt * 1000).toISOString() } };
    },

    /** API-74: server re-reads claims after verify; only a real aal2 claim counts. */
    async mfaVerify(input: unknown): Promise<Outcome> {
      const body = parse(
        z.strictObject({ factorId: z.uuid(), challengeId: z.uuid(), code: z.string().regex(/^[0-9]{6}$/) }),
        input,
      );
      if (!body) return fail(400, "INVALID_INPUT");
      const actor = await currentActor();
      if (!actor) return fail(401, "AUTH_REQUIRED");
      if (actor.role === "customer" || actor.status !== "active") return fail(403, "FORBIDDEN");
      const { error } = await provider.verify(body.factorId, body.challengeId, body.code);
      if (error) return fail(400, "INVALID_PROOF");
      const upgraded = await currentActor();
      if (!upgraded || upgraded.aal !== "aal2") return fail(400, "INVALID_PROOF");
      return { status: 200, body: { aal: "aal2", next: landingPath(upgraded) } };
    },

    /** Guard used by staff/customer routes. */
    async require(roles: readonly ("customer" | "worker" | "admin")[]) {
      return authorize(await currentActor(), roles);
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
