import Link from "next/link";
import { Suspense } from "react";
import { DatePicker } from "@/components/ui/date-picker";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { WorkerTile } from "@/components/workers/worker-tile";
import { ResultsPager } from "@/components/workers/results-pager";
import { labelText, toWorkerTile } from "@/lib/catalog/present";
import { runWorkerSearch, type SearchableWorker } from "@/lib/catalog/search";
import { formatText } from "@/lib/i18n/catalog-tools";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import type { ServicesResponse } from "@/lib/types/catalog";

type Props = { locale: Locale; query: URLSearchParams; services: ServicesResponse; workers: readonly SearchableWorker[] };

export function WorkerSearchView({ locale, query, services, workers }: Props) {
  const messages = getMessages(locale);
  const text = messages.workers.search;
  const result = runWorkerSearch(query, services, workers);
  const errors = result.ok ? {} : result.errors;
  const error = (key: keyof typeof errors) => (errors[key] ? text.errors[errors[key]] : undefined);
  const value = (key: string) => query.get(key) ?? "";
  const numbers = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD");
  return (
    <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-[1200px] px-4 py-12 md:px-8">
      <h1 className="text-3xl font-semibold">{text.title}</h1>
      <p className="mt-2 text-muted">{text.intro}</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <form method="get" action="/workers" aria-labelledby="filters-title" className="space-y-4">
          <h2 id="filters-title" className="text-xl font-semibold">{text.filtersTitle}</h2>
          <Select id="city" name="city" label={text.city} defaultValue={value("city")} error={error("city")}>
            <option value="">{text.any}</option>
            {services.cities.map((c) => <option key={c.id} value={c.slug}>{labelText("cities", c, locale)}</option>)}
          </Select>
          <Select id="category" name="category" label={text.category} defaultValue={value("category")} error={error("category")}>
            <option value="">{text.any}</option>
            {services.categories.map((c) => <option key={c.id} value={c.slug}>{labelText("categories", c, locale)}</option>)}
          </Select>
          <DatePicker id="date" name="date" label={text.date} defaultValue={value("date")} error={error("date")} hint={text.dateNote} />
          <Input id="minPrice" name="minPrice" label={text.minPrice} inputMode="decimal" defaultValue={value("minPrice")} error={error("minPrice")} />
          <Input id="maxPrice" name="maxPrice" label={text.maxPrice} inputMode="decimal" defaultValue={value("maxPrice")} error={error("maxPrice")} />
          <Select id="sort" name="sort" label={text.sort} defaultValue={value("sort") || "recommended"} error={error("sort")}>
            {(Object.keys(text.sorts) as (keyof typeof text.sorts)[]).map((key) => <option key={key} value={key}>{text.sorts[key]}</option>)}
          </Select>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="inline-flex min-h-11 items-center rounded-sm bg-primary px-4 py-2 font-medium text-surface">{text.submit}</button>
            <Link href="/workers" className="inline-flex min-h-11 items-center rounded-sm border border-control-border px-4 py-2">{text.reset}</Link>
          </div>
        </form>
        <section aria-labelledby="results-title">
          {!result.ok ? (
            <h2 id="results-title" role="alert" className="text-xl font-semibold text-danger">{text.errorTitle}</h2>
          ) : result.total === 0 ? (
            <>
              <h2 id="results-title" className="sr-only">{formatText(text.results, { count: numbers.format(0) })}</h2>
              <EmptyState id="no-workers" locale={locale} action={<Link href="/workers" className="inline-flex min-h-11 items-center underline">{text.reset}</Link>} />
            </>
          ) : (
            <>
              <h2 id="results-title" aria-live="polite" className="text-xl font-semibold">{formatText(text.results, { count: numbers.format(result.total) })}</h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {result.items.map(({ card }) => {
                  const tile = toWorkerTile(card);
                  return tile && <li key={card.id}><WorkerTile worker={tile} locale={locale} labels={messages.workers.tile} /></li>;
                })}
              </ul>
              <div className="mt-6">
                <Suspense>
                  <ResultsPager page={result.page} pageCount={result.pageCount} label={text.pagination} previousLabel={text.previous}
                    nextLabel={text.next} currentLabel={formatText(text.page, { page: numbers.format(result.page), count: numbers.format(result.pageCount) })} />
                </Suspense>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
