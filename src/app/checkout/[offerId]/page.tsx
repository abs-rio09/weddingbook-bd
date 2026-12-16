import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CheckoutFlow } from "@/components/booking/checkout-flow";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { loadCheckout } from "@/server/catalog/pages";
import { customerGate, loadCustomerProfile } from "@/server/customer/pages";
import { getGuestCsrfToken } from "@/server/guest";
import type { LiveConfig } from "@/lib/booking/checkout-driver";

export const metadata: Metadata = { title: "Book a service", robots: { index: false } };

// Live checkout (API-14/15/19; guests also API-11/12) when the catalogue and guest keys are
// configured; a signed-in customer books on their account without an email code.
// Otherwise the fictional preview flow, which never creates anything.
export default async function CheckoutPage({ params }: PageProps<"/checkout/[offerId]">) {
  const [locale, { offerId }] = await Promise.all([getRequestLocale(), params]);
  await connection();
  const data = await loadCheckout(offerId, new Date());
  if (!data) notFound();
  const preCsrf = data.source === "live" ? await getGuestCsrfToken("pre") : null;
  let live: LiveConfig | undefined = preCsrf && data.eventCityId
    ? { preCsrf, eventCityId: data.eventCityId, offerId: data.context.offer.id } : undefined;
  if (live) {
    const gate = await customerGate();
    if (gate.kind === "customer") {
      const profile = await loadCustomerProfile(gate.authUserId);
      live = { ...live, actor: "customer", prefill: { name: profile?.displayName ?? "", phone: profile?.phone ?? "" } };
    }
  }
  return <CheckoutFlow locale={locale} context={data.context} live={live} />;
}
