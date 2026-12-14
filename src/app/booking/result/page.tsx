import { connection } from "next/server";
import { Suspense } from "react";
import { LiveResult } from "@/components/booking/live-result";
import { PaymentResultView } from "@/components/result/payment-result-view";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { demoPaymentStates } from "@/lib/mocks/payment";
import { getGuestCsrfToken } from "@/server/guest";
import { loadGuestResult } from "@/server/history/pages";

async function Content() {
  const locale = await getRequestLocale();
  await connection();
  const result = await loadGuestResult();
  if (result.kind === "unconfigured") return <PaymentResultView locale={locale} payment={demoPaymentStates.pending} />;
  const booking = result.kind === "booking" ? result.booking : null;
  return <LiveResult locale={locale} booking={booking} csrf={booking ? await getGuestCsrfToken("guest") : null} />;
}
/** Never read gateway return parameters as payment evidence: state comes from this browser's guest grant. */
export default function Page() {
  return <Suspense fallback={null}><Content /></Suspense>;
}
