/**
 * Browser calls for the signed-in customer area (B06-08). The session lives in the
 * Supabase SSR cookies; every write is same-origin JSON and the server checks Origin.
 */
type Fetch = typeof fetch;
export type ApiResult<T> = { ok: true; status: number; data: T | null } | { ok: false; status: number; code: string | null };

export async function postJson<T>(path: string, body: unknown, method = "POST", fetcher: Fetch = fetch): Promise<ApiResult<T>> {
  try {
    const r = await fetcher(path, {
      method, credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const json = r.status === 204 ? {} : ((await r.json().catch(() => ({}))) as { data?: T; error?: { code?: string } });
    return r.ok ? { ok: true, status: r.status, data: json.data ?? null } : { ok: false, status: r.status, code: json.error?.code ?? null };
  } catch {
    return { ok: false, status: 0, code: null };
  }
}

/** Only same-origin absolute paths from the login answer; anything else lands on the bookings page. */
export function safeNext(next: unknown): string {
  return typeof next === "string" && /^\/[A-Za-z0-9/_-]*$/.test(next) && !next.startsWith("//") ? next : "/dashboard/bookings";
}

export const PHONE = /^\+?[0-9]{6,15}$/;
export const isEmailAddress = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) && value.trim().length <= 254;
