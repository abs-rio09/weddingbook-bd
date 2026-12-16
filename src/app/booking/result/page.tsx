import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LiveResult } from "@/components/booking/live-result";
import { PaymentResultView } from "@/components/result/payment-result-view";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { demoPaymentStates } from "@/lib/mocks/payment";
import { getGuestCsrfToken } from "@/server/guest";
import { customerGate } from "@/server/customer/pages";
import { loadGuestResult } from "@/server/history/pages";

async function Content() {
  const locale = await getRequestLocale();
  await connection();
  const result = await loadGuestResult();
  if (result.kind === "unconfigured") return <PaymentResultView locale={locale} payment={demoPaymentStates.pending} />;
  const booking = result.kind === "booking" ? result.booking : null;
  // A signed-in customer returning from the gateway finds the booking in their own list.
  if (!booking && (await customerGate()).kind === "customer") redirect("/dashboard/bookings");
  const [csrf, preCsrf] = booking ? await Promise.all([getGuestCsrfToken("guest"), getGuestCsrfToken("pre")]) : [null, null];
  return <LiveResult locale={locale} booking={booking} csrf={csrf} preCsrf={preCsrf} />;
}
/** Never read gateway return parameters as payment evidence: state comes from this browser's guest grant (or the customer's own list). */
export default function Page() {
  return <Suspense fallback={null}><Content /></Suspense>;
}
