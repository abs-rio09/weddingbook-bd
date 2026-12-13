import { Suspense } from "react";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { AccountView, type AccountScreen } from "./account-view";
async function Content({ screen }: { screen: AccountScreen }) {
  return <AccountView locale={await getRequestLocale()} screen={screen} />;
}
export function AccountPage({ screen }: { screen: AccountScreen }) {
  return <Suspense fallback={null}><Content screen={screen} /></Suspense>;
}
