/**
 * CSRF defence for cookie-authenticated POSTs: the Origin header must equal the
 * trusted app origin (APP_ORIGIN). Requests without Origin are rejected.
 */
export function isTrustedOrigin(originHeader: string | null, trustedOrigin: string): boolean {
  if (!originHeader) return false;
  try {
    return new URL(originHeader).origin === new URL(trustedOrigin).origin;
  } catch {
    return false;
  }
}

/** APP_ORIGIN, or the request's own origin only for local/test environments. */
export function trustedOriginFor(requestUrl: string, env: Record<string, string | undefined> = process.env): string | null {
  if (env.APP_ORIGIN) return env.APP_ORIGIN;
  return env.WB_ENV === "local" || env.WB_ENV === "test" ? new URL(requestUrl).origin : null;
}
