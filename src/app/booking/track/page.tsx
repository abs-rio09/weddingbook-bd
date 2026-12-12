import type { Metadata } from "next";
import { TrackFlow } from "@/components/booking/track-flow";
import { getRequestLocale } from "@/lib/i18n/request-locale";

export const metadata: Metadata = { title: "Track a booking", robots: { index: false } };

export default async function TrackPage() {
  return <TrackFlow locale={await getRequestLocale()} />;
}
