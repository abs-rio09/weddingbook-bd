import { Suspense } from "react";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import type { AdminScreen } from "@/lib/types/admin-preview";
import { AdminView } from "./admin-view";
async function Content({ screen }: { screen: AdminScreen }) {
  return <AdminView locale={await getRequestLocale()} screen={screen} />;
}
export function AdminPage({ screen }: { screen: AdminScreen }) {
  return <Suspense fallback={null}><Content screen={screen} /></Suspense>;
}
