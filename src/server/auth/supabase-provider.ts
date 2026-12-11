import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthProvider, ProviderResult } from "@/server/auth/service";

const ok = <T>(data: T): ProviderResult<T> => ({ data, error: null });
const err = (e: { message: string; code?: string }): ProviderResult<never> => ({
  data: null,
  error: { message: e.message, code: e.code },
});

/** Supabase Auth adapter. Identity is taken only from verified JWT claims (getClaims). */
export function supabaseAuthProvider(supabase: SupabaseClient): AuthProvider {
  return {
    async getClaims() {
      const { data, error } = await supabase.auth.getClaims();
      if (error || !data?.claims?.sub) return null;
      return { sub: data.claims.sub, aal: data.claims.aal };
    },
    async signUp(email, password, displayName, redirectTo) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        // displayName is a label only; it never grants a role.
        options: { emailRedirectTo: redirectTo, data: { displayName } },
      });
      return error ? err(error) : ok(null);
    },
    async signIn(email, password) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error ? err(error) : ok(null);
    },
    async signOut() {
      const { error } = await supabase.auth.signOut();
      return error ? err(error) : ok(null);
    },
    async resetRequest(email, redirectTo) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      return error ? err(error) : ok(null);
    },
    async updatePassword(newPassword) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      return error ? err(error) : ok(null);
    },
    async displayName() {
      const { data } = await supabase.auth.getUser();
      const name = data.user?.user_metadata?.displayName;
      return typeof name === "string" && name.trim() ? name.trim().slice(0, 100) : null;
    },
    async listFactors() {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) return err(error);
      return ok(
        data.all.map((f) => ({ id: f.id, status: f.status, factorType: f.factor_type, friendlyName: f.friendly_name })),
      );
    },
    async enrollTotp(friendlyName) {
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName });
      if (error) return err(error);
      return ok({ id: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret, uri: data.totp.uri });
    },
    async challenge(factorId) {
      const { data, error } = await supabase.auth.mfa.challenge({ factorId });
      if (error) return err(error);
      return ok({ id: data.id, expiresAt: data.expires_at });
    },
    async verify(factorId, challengeId, code) {
      const { error } = await supabase.auth.mfa.verify({ factorId, challengeId, code });
      return error ? err(error) : ok(null);
    },
  };
}
