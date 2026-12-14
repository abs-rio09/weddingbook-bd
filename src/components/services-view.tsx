import Link from "next/link";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { labelText } from "@/lib/catalog/present";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import { mockServices } from "@/lib/mocks/catalog";

export function ServicesView({ locale }: { locale: Locale }) {
  const t = getMessages(locale).services;
  return <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 md:px-8">
    <p className="rounded-md border border-control-border bg-surface p-4 text-sm">{t.preview}</p>
    <h1 className="text-3xl font-semibold">{t.title}</h1><p>{t.intro}</p>
    {mockServices.categories.length === 0 ? <EmptyState id="services-empty" locale={locale} title={getMessages(locale).states.empty} description={getMessages(locale).states.emptyHint} /> : <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{mockServices.categories.map((category) => <li key={category.id}><Card>
      <h2 className="text-xl font-semibold">{labelText("categories", category, locale)}</h2>
      <Link className="mt-3 inline-flex min-h-11 items-center rounded-sm underline" href={`/workers?category=${encodeURIComponent(category.slug)}`}>{t.browse}</Link>
    </Card></li>)}</ul>}
    <Link className="inline-flex min-h-11 items-center rounded-sm underline" href="/compare">{t.compare}</Link>
  </main>;
}
