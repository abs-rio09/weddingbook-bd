import type { Metadata } from "next";
import { TrackFlow } from "@/components/booking/track-flow";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { getMutateExecutor, getReadExecutor } from "@/server/db";
import { getGuestCsrfToken } from "@/server/guest";

export const metadata: Metadata = { title: "Track a booking", robots: { index: false } };

// Live tracking (API-11 track → API-12 → API-17) when the DB and guest keys are configured; preview otherwise.
export default async function TrackPage() {
  const [locale, preCsrf] = await Promise.all([getRequestLocale(), getGuestCsrfToken("pre")]);
  const live = preCsrf && getReadExecutor() && getMutateExecutor() ? { preCsrf } : undefined;
  return <TrackFlow locale={locale} live={live} />;
}
