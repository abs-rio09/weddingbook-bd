/**
 * Server-side actor model. Identity comes from a verified provider JWT (sub, aal);
 * role and status always come from the live account row (IDENTITY.md), never from
 * JWT claims or user metadata.
 */
export type Role = "customer" | "worker" | "admin";
export type AccountStatus = "invited" | "active" | "suspended" | "revoked";
export type Aal = "aal1" | "aal2";

export type AccountRecord = { accountId: string; role: Role; status: AccountStatus };

export type Actor = AccountRecord & { authUserId: string; aal: Aal };

export type VerifiedClaims = { sub: string; aal?: unknown };

export type AccountLookup = (authUserId: string) => Promise<AccountRecord | null>;

export async function resolveActor(claims: VerifiedClaims | null, lookup: AccountLookup): Promise<Actor | null> {
  if (!claims?.sub) return null;
  const account = await lookup(claims.sub);
  if (!account) return null;
  // Anything other than an explicit aal2 claim is treated as aal1.
  const aal: Aal = claims.aal === "aal2" ? "aal2" : "aal1";
  return { ...account, authUserId: claims.sub, aal };
}

export type AuthFailure = "AUTH_REQUIRED" | "FORBIDDEN" | "MFA_REQUIRED";

export type AuthDecision = { ok: true; actor: Actor } | { ok: false; code: AuthFailure };

/**
 * Deny-by-default authorization. Admin business operations always need AAL2.
 * Suspended, revoked or invited accounts are denied even with a valid session.
 */
export function authorize(actor: Actor | null, roles: readonly Role[]): AuthDecision {
  if (!actor) return { ok: false, code: "AUTH_REQUIRED" };
  if (actor.status !== "active") return { ok: false, code: "FORBIDDEN" };
  if (!roles.includes(actor.role)) return { ok: false, code: "FORBIDDEN" };
  if (actor.role === "admin" && actor.aal !== "aal2") return { ok: false, code: "MFA_REQUIRED" };
  return { ok: true, actor };
}

/** Where a signed-in actor lands after login (role-specific UI, no silent customer mode). */
export function landingPath(actor: Actor): string {
  switch (actor.role) {
    case "admin":
      return actor.aal === "aal2" ? "/admin" : "/auth/mfa";
    case "worker":
      return "/worker/dashboard";
    default:
      return "/dashboard/bookings";
  }
}
