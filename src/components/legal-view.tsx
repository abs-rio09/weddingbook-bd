import Link from "next/link";
import { getMessages, type Locale } from "@/lib/i18n/locale";

export const legalRoutes = {
  terms: "/terms", privacy: "/privacy", cancellation: "/cancellation-policy", help: "/help",
} as const;
export type LegalPage = keyof typeof legalRoutes;
export function LegalView({ locale, page }: { locale: Locale; page: LegalPage }) {
  const t = getMessages(locale).legal;
  const content = t.pages[page];
  return <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 md:px-8">
    <p className="rounded-md border border-control-border bg-surface p-4 text-sm">{t.preview}</p>
    <nav aria-label={t.navigation} className="flex flex-wrap gap-3">{(Object.keys(legalRoutes) as LegalPage[]).map((key) => (
      <Link key={key} href={legalRoutes[key]} aria-current={key === page ? "page" : undefined} className="inline-flex min-h-11 items-center rounded-sm underline">{t.pages[key].title}</Link>
    ))}</nav>
    <h1 className="text-3xl font-semibold">{content.title}</h1>
    <p className="font-semibold text-primary">{t.demoNotice}</p>
    <section aria-labelledby="scope-title" className="space-y-3">
      <h2 id="scope-title" className="text-xl font-semibold">{t.scope}</h2><p className="leading-relaxed">{content.scope}</p>
    </section>
    <section aria-labelledby="next-title" className="space-y-3">
      <h2 id="next-title" className="text-xl font-semibold">{t.next}</h2><p className="leading-relaxed">{content.next}</p>
    </section>
    <div className="flex flex-wrap gap-4">
      <Link href="/workers" className="inline-flex min-h-11 items-center rounded-sm underline">{t.browse}</Link>
      <Link href="/booking/track" className="inline-flex min-h-11 items-center rounded-sm underline">{t.track}</Link>
    </div>
  </main>;
}
