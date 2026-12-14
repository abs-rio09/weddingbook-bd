import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CheckoutFlow } from "@/components/booking/checkout-flow";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { loadCheckout } from "@/server/catalog/pages";
import { getGuestCsrfToken } from "@/server/guest";

export const metadata: Metadata = { title: "Book a service", robots: { index: false } };

// Live guest checkout (API-14/11/12/15/19) when the catalogue and guest keys are configured;
// otherwise the fictional preview flow, which never creates anything.
export default async function CheckoutPage({ params }: PageProps<"/checkout/[offerId]">) {
  const [locale, { offerId }] = await Promise.all([getRequestLocale(), params]);
  await connection();
  const data = await loadCheckout(offerId, new Date());
  if (!data) notFound();
  const preCsrf = data.source === "live" ? await getGuestCsrfToken("pre") : null;
  const live = preCsrf && data.eventCityId ? { preCsrf, eventCityId: data.eventCityId, offerId: data.context.offer.id } : undefined;
  return <CheckoutFlow locale={locale} context={data.context} live={live} />;
}
