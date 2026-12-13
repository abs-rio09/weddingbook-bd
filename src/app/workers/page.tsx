import type { Metadata } from "next";
import { WorkerSearchView } from "@/components/workers/worker-search-view";
import { toQuery } from "@/lib/catalog/search";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { loadWorkerSearch } from "@/server/catalog/pages";

export const metadata: Metadata = { title: "Find workers" };

// Live catalogue (API-01/02) when the read pool is configured, fictional mocks otherwise.
export default async function WorkersPage({ searchParams }: PageProps<"/workers">) {
  const [locale, params] = await Promise.all([getRequestLocale(), searchParams]);
  const query = toQuery(params);
  const { services, workers } = await loadWorkerSearch(query);
  return <WorkerSearchView locale={locale} query={query} services={services} workers={workers} />;
}
