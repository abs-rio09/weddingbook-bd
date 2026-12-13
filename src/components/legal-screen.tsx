import { Suspense } from "react";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { LegalView, type LegalPage } from "./legal-view";
async function Content({ page }: { page: LegalPage }) {
  return <LegalView locale={await getRequestLocale()} page={page} />;
}
export function LegalScreen({ page }: { page: LegalPage }) {
  return <Suspense fallback={null}><Content page={page} /></Suspense>;
}
