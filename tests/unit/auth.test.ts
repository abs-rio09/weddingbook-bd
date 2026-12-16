import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { authorize, landingPath, resolveActor, type AccountRecord, type Actor } from "@/server/auth/actor";
import { createAuthService, type AuthProvider, type IdentityStore } from "@/server/auth/service";
import { isTrustedOrigin, trustedOriginFor } from "@/server/security/origin";

const SUB = "11111111-1111-4111-8111-111111111111";
const ACCOUNT = "22222222-2222-4222-8222-222222222222";
const FACTOR = "33333333-3333-4333-8333-333333333333";
const CHALLENGE = "44444444-4444-4444-8444-444444444444";

const actor = (over: Partial<Actor> = {}): Actor => ({
  authUserId: SUB,
  accountId: ACCOUNT,
  role: "customer",
  status: "active",
  aal: "aal1",
  ...over,
});

describe("authorize", () => {
  it("requires a session", () => {
    expect(authorize(null, ["customer"])).toEqual({ ok: false, code: "AUTH_REQUIRED" });
  });
  it("denies suspended, revoked and invited accounts", () => {
    for (const status of ["suspended", "revoked", "invited"] as const) {
      expect(authorize(actor({ status }), ["customer"])).toEqual({ ok: false, code: "FORBIDDEN" });
    }
  });
  it("denies roles not on the list", () => {
    expect(authorize(actor({ role: "worker" }), ["admin"])).toEqual({ ok: false, code: "FORBIDDEN" });
  });
  it("denies an AAL1 admin and allows an AAL2 admin", () => {
    expect(authorize(actor({ role: "admin" }), ["admin"])).toEqual({ ok: false, code: "MFA_REQUIRED" });
    expect(authorize(actor({ role: "admin", aal: "aal2" }), ["admin"]).ok).toBe(true);
  });
  it("sends an AAL1 admin to MFA, never to the customer area", () => {
    expect(landingPath(actor({ role: "admin" }))).toBe("/auth/mfa");
    expect(landingPath(actor({ role: "worker" }))).toBe("/worker/dashboard");
  });
});

describe("resolveActor", () => {
  it("takes the role from the account lookup, not from claims", async () => {
    const lookup = vi.fn(async (): Promise<AccountRecord> => ({ accountId: ACCOUNT, role: "customer", status: "active" }));
    const claims = { sub: SUB, aal: "aal2", role: "admin", app_metadata: { role: "admin" } };
    const resolved = await resolveActor(claims, lookup);
    expect(resolved?.role).toBe("customer");
    expect(lookup).toHaveBeenCalledWith(SUB);
  });
  it("treats unknown aal values as aal1", async () => {
    const lookup = async (): Promise<AccountRecord> => ({ accountId: ACCOUNT, role: "admin", status: "active" });
    expect((await resolveActor({ sub: SUB, aal: "AAL2" }, lookup))?.aal).toBe("aal1");
  });
});

describe("origin check", () => {
  it("accepts only the exact trusted origin", () => {
    expect(isTrustedOrigin("https://app.example.invalid", "https://app.example.invalid")).toBe(true);
    expect(isTrustedOrigin("https://evil.example.invalid", "https://app.example.invalid")).toBe(false);
    expect(isTrustedOrigin(null, "https://app.example.invalid")).toBe(false);
    expect(isTrustedOrigin("not a url", "https://app.example.invalid")).toBe(false);
  });
  it("falls back to the request origin only in local/test", () => {
    expect(trustedOriginFor("http://localhost:3000/x", { WB_ENV: "local" })).toBe("http://localhost:3000");
    expect(trustedOriginFor("http://localhost:3000/x", { WB_ENV: "preview" })).toBeNull();
    expect(trustedOriginFor("http://x/y", { APP_ORIGIN: "https://app.example.invalid" })).toBe("https://app.example.invalid");
  });
});

function setup(opts: { account?: AccountRecord | null; aal?: string; signInError?: boolean; factors?: string[] } = {}) {
  let account = opts.account === undefined ? null : opts.account;
  let aal = opts.aal ?? "aal1";
  let signedIn = true;
  const provider: AuthProvider = {
    getClaims: async () => (signedIn ? { sub: SUB, aal } : null),
    signUp: vi.fn(async () => ({ data: null, error: { message: "User already registered" } })),
    signIn: vi.fn(async () => (opts.signInError ? { data: null, error: { message: "bad" } } : { data: null, error: null })),
    signOut: vi.fn(async () => {
      signedIn = false;
      return { data: null, error: null };
    }),
    resetRequest: vi.fn(async () => ({ data: null, error: null })),
    updatePassword: vi.fn(async () => ({ data: null, error: null })),
    displayName: async () => "Demo Customer",
    listFactors: async () => ({
      data: (opts.factors ?? []).map((status) => ({ id: FACTOR, status, factorType: "totp", friendlyName: "phone" })),
      error: null,
    }),
    enrollTotp: async () => ({ data: { id: FACTOR, qrCode: "data:image/svg+xml;x", secret: "S", uri: "otpauth://x" }, error: null }),
    challenge: async () => ({ data: { id: CHALLENGE, expiresAt: 1_900_000_000 }, error: null }),
    verify: vi.fn(async () => {
      aal = "aal2";
      return { data: null, error: null };
    }),
  };
  const store: IdentityStore = {
    lookup: async () => account,
    registerCustomer: vi.fn(async () => {
      account = { accountId: ACCOUNT, role: "customer", status: "active" };
      return { ...account, created: true };
    }),
    acceptWorkerInvite: vi.fn(async (_sub: string, digest: string) => {
      if (digest !== createHash("sha256").update("valid-invite-token-123").digest("hex")) throw new Error("invalid");
      account = { accountId: ACCOUNT, role: "worker", status: "active" };
      return account;
    }),
  };
  return { provider, store, service: createAuthService(provider, store, "https://app.example.invalid") };
}

describe("auth service", () => {
  it("signup is generic even when the email exists (no enumeration)", async () => {
    const { service } = setup();
    const out = await service.signup({ email: "a@example.invalid", password: "long-enough-pw", displayName: "A" });
    expect(out).toEqual({ status: 202, body: { accepted: true } });
  });

  it("signup rejects role fields and unknown keys", async () => {
    const { service, provider } = setup();
    const out = await service.signup({ email: "a@example.invalid", password: "long-enough-pw", displayName: "A", role: "admin" });
    expect(out.status).toBe(400);
    expect(provider.signUp).not.toHaveBeenCalled();
  });

  it("first login after confirmation registers a customer, never another role", async () => {
    const { service, store } = setup();
    const out = await service.login({ email: "a@example.invalid", password: "pw" });
    expect(store.registerCustomer).toHaveBeenCalledWith(SUB, "Demo Customer");
    expect(out).toEqual({ status: 200, body: { role: "customer", aal: "aal1", next: "/dashboard/bookings" } });
  });

  it("login of a suspended account signs out and is forbidden", async () => {
    const { service, provider } = setup({ account: { accountId: ACCOUNT, role: "worker", status: "suspended" } });
    expect((await service.login({ email: "a@example.invalid", password: "pw" })).status).toBe(403);
    expect(provider.signOut).toHaveBeenCalled();
  });

  it("wrong password is a generic 401", async () => {
    const { service } = setup({ signInError: true });
    expect(await service.login({ email: "a@example.invalid", password: "pw" })).toEqual({ status: 401, code: "AUTH_REQUIRED" });
  });

  it("invite acceptance binds by token digest and rejects a wrong token", async () => {
    const bad = setup();
    expect((await bad.service.acceptInvite({ inviteToken: "wrong-invite-token-000", newPassword: "long-enough-pw" })).status).toBe(400);
    expect(bad.provider.updatePassword).not.toHaveBeenCalled();

    const good = setup();
    const out = await good.service.acceptInvite({ inviteToken: "valid-invite-token-123", newPassword: "long-enough-pw" });
    expect(out.status).toBe(200);
    expect(good.provider.updatePassword).toHaveBeenCalled();
  });

  it("MFA endpoints are staff-only", async () => {
    const { service } = setup({ account: { accountId: ACCOUNT, role: "customer", status: "active" } });
    expect((await service.mfaStatus()).status).toBe(403);
  });

  it("admin with a verified factor at AAL1 cannot enroll another factor", async () => {
    const { service } = setup({ account: { accountId: ACCOUNT, role: "admin", status: "active" }, factors: ["verified"] });
    expect(await service.mfaEnroll({})).toEqual({ status: 403, code: "RECENT_MFA_REQUIRED" });
  });

  it("MFA status never returns secrets and suggests the next step", async () => {
    const { service } = setup({ account: { accountId: ACCOUNT, role: "admin", status: "active" }, factors: ["verified"] });
    const out = await service.mfaStatus();
    expect(JSON.stringify(out.body)).not.toContain("secret");
    expect(out.body).toMatchObject({ aal: "aal1", nextAction: "challenge" });
  });

  it("verify upgrades to AAL2 and admin guard then passes", async () => {
    const { service } = setup({ account: { accountId: ACCOUNT, role: "admin", status: "active" }, factors: ["verified"] });
    expect((await service.require(["admin"])).ok).toBe(false);
    const out = await service.mfaVerify({ factorId: FACTOR, challengeId: CHALLENGE, code: "123456" });
    expect(out).toEqual({ status: 200, body: { aal: "aal2", next: "/admin" } });
    expect((await service.require(["admin"])).ok).toBe(true);
  });
});
