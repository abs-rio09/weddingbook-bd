import { notFound } from "next/navigation";
import { CheckoutFlow } from "@/components/booking/checkout-flow";
import { findMockCheckout } from "@/lib/catalog/mock-checkout";
import { getRequestLocale } from "@/lib/i18n/request-locale";

export default async function CheckoutPage({ params }: PageProps<"/checkout/[offerId]">) {
  const [locale, { offerId }] = await Promise.all([getRequestLocale(), params]);
  const context = findMockCheckout(offerId);
  if (!context) notFound();
  return <CheckoutFlow locale={locale} context={context} />;
}
