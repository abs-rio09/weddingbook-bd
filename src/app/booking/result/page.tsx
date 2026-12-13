import { Suspense } from "react";
import { PaymentResultView } from "@/components/result/payment-result-view";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { demoPaymentStates } from "@/lib/mocks/payment";

async function Content() {
  return <PaymentResultView locale={await getRequestLocale()} payment={demoPaymentStates.pending} />;
}
/** Never read gateway return parameters as payment evidence. */
export default function Page() {
  return <Suspense fallback={null}><Content /></Suspense>;
}
