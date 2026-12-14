import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import { formatBDT } from "@/lib/format/bdt";
import { mockWorkersPage } from "@/lib/mocks/catalog";

export const comparisonOffers = mockWorkersPage.items.filter((worker) => worker.isDemo)
  .flatMap((worker) => worker.offers.filter((offer) => offer.active).map((offer) => ({ worker, offer })));
export function selectComparison(raw: string | string[] | undefined) {
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > 3) return null;
  if (raw.some((id) => !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id))) return null;
  const ids = raw.map((id) => id.toLowerCase());
  if (new Set(ids).size !== ids.length) return null;
  const selected: typeof comparisonOffers = [];
  for (const id of ids) {
    const item = comparisonOffers.find(({ offer }) => offer.id === id);
    if (!item) return null;
    selected.push(item);
  }
  return selected;
}
export function CompareView({ locale, ids }: { locale: Locale; ids?: string | string[] }) {
  const t = getMessages(locale).compare;
  const selected = selectComparison(ids);
  const titles: Record<string, string> = t.offerTitles;
  const scope: Record<string, string> = t.scope;
  const text = (value: string) => Object.hasOwn(scope, value) ? scope[value] : t.seeProfile;
  return <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 md:px-8">
    <p className="rounded-md border border-control-border bg-surface p-4 text-sm">{t.preview}</p>
    <h1 className="text-3xl font-semibold">{t.title}</h1><p>{t.intro}</p>
    {ids !== undefined && !selected && <ErrorState locale={locale} message={t.invalid} />}
    {selected && <div className="grid gap-4 md:grid-cols-3">{selected.map(({ worker, offer }) => <Card key={offer.id}>
      <p className="text-sm text-muted">{t.demo}</p>
      <h2 className="text-xl font-semibold">{Object.hasOwn(titles, offer.title) ? titles[offer.title] : t.offer}</h2>
      <p lang="en">{worker.displayName}</p>
      <dl className="my-4 space-y-2"><dt>{t.price}</dt><dd>{formatBDT(offer.priceMinor, locale)}</dd>
        <dt>{t.advance}</dt><dd>{formatBDT(offer.estimatedAdvanceMinor, locale)}</dd>
        <dt>{t.duration}</dt><dd>{offer.durationText ? text(offer.durationText) : t.seeProfile}</dd></dl>
      <h3 className="font-semibold">{t.includes}</h3><ul className="mb-3 list-inside list-disc">{offer.inclusions.map((value, index) => <li key={index}>{text(value)}</li>)}</ul>
      <h3 className="font-semibold">{t.excludes}</h3><ul className="list-inside list-disc">{offer.exclusions.map((value, index) => <li key={index}>{text(value)}</li>)}</ul>
      <Link className="mt-3 inline-flex min-h-11 items-center rounded-sm underline" href={`/workers/${encodeURIComponent(worker.slug)}`}>{t.profile}</Link>
    </Card>)}</div>}
    <form action="/compare" method="get" className="space-y-4">
      <fieldset><legend className="text-xl font-semibold">{t.choose}</legend>
        {comparisonOffers.length === 0 && <EmptyState id="compare-empty" locale={locale} title={getMessages(locale).states.empty} description={getMessages(locale).states.emptyHint} />}
        <div className="mt-3 grid gap-2 sm:grid-cols-2">{comparisonOffers.slice(0, 6).map(({ worker, offer }) => <label key={offer.id} className="flex min-h-11 items-center gap-3 rounded-sm border border-control-border p-3">
          <input type="checkbox" name="ids" value={offer.id} defaultChecked={selected?.some((item) => item.offer.id === offer.id)} className="h-5 w-5 shrink-0" />
          <span><span lang="en">{worker.displayName}</span> — {Object.hasOwn(titles, offer.title) ? titles[offer.title] : t.offer}</span>
        </label>)}</div>
      </fieldset><Button type="submit">{t.submit}</Button>
    </form>
  </main>;
}
