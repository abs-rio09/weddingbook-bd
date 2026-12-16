import { connection } from "next/server";
import { Suspense } from "react";
import { AccountPage } from "@/components/account/account-screen";
import { LiveAuthForm, type AuthScreen } from "@/components/customer/live-auth-form";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { authConfigured } from "@/server/customer/pages";

const PREVIEW = { login: "login", register: "register", forgot: "forgot" } as const;

async function Live({ screen }: { screen: AuthScreen }) {
  return <LiveAuthForm locale={await getRequestLocale()} screen={screen} />;
}
async function Choose({ screen }: { screen: AuthScreen }) {
  await connection();
  return authConfigured() ? <Live screen={screen} /> : <AccountPage screen={PREVIEW[screen]} />;
}
/** Live sign-in/sign-up/reset when Supabase Auth is configured, the fictional preview otherwise. */
export function AuthPage({ screen }: { screen: AuthScreen }) {
  return <Suspense fallback={null}><Choose screen={screen} /></Suspense>;
}
