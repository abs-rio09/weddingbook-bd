import type { Metadata } from "next";
import { WorkerSearchView } from "@/components/workers/worker-search-view";
import { toQuery, toSearchable } from "@/lib/catalog/search";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { mockAvailability, mockServices, mockWorkerDetail, mockWorkersPage } from "@/lib/mocks/catalog";

export const metadata: Metadata = { title: "Find workers" };

// Fictional mock catalog; only the detail mock worker has mock availability dates.
const workers = toSearchable(mockWorkersPage.items, {
  [mockWorkerDetail.slug]: mockAvailability.dates.filter((d) => d.available).map((d) => d.date),
});

export default async function WorkersPage({ searchParams }: PageProps<"/workers">) {
  const [locale, params] = await Promise.all([getRequestLocale(), searchParams]);
  return <WorkerSearchView locale={locale} query={toQuery(params)} services={mockServices} workers={workers} />;
}
