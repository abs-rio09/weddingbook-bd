import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PRE_COOKIE = "__Host-wb_pre";

/**
 * Guest pre-session (docs/data/AMENDMENTS-v0.4.md): an opaque 256-bit browser token
 * that guest CSRF tokens and OTP proofs are bound to. Set once; rotated after verify.
 */
function ensurePreSession(request: NextRequest, response: NextResponse) {
  if (request.cookies.get(PRE_COOKIE)) return response;
  const value = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
  request.cookies.set(PRE_COOKIE, value);
  const next = NextResponse.next({ request });
  for (const c of response.cookies.getAll()) next.cookies.set(c);
  next.cookies.set(PRE_COOKIE, value, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 2 * 60 * 60 });
  return next;
}

/**
 * Refreshes the Supabase session cookie on each request (@supabase/ssr pattern).
 * Authorization never happens here: route handlers re-verify claims and read the
 * live account role from the database.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return ensurePreSession(request, NextResponse.next({ request }));

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });
  // Validates (and if needed refreshes) the session; result is not trusted here.
  await supabase.auth.getClaims();
  return ensurePreSession(request, response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
