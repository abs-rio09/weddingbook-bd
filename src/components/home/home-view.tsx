import Link from "next/link";
import { LandingHero } from "@/components/landing-hero";
import { WorkerTile } from "@/components/workers/worker-tile";
import { labelText, toWorkerTile } from "@/lib/catalog/present";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import type { ServicesResponse, WorkerCard } from "@/lib/types/catalog";
import type { WorkerTileData } from "@/lib/types/worker-tile";

type HomeViewProps = { locale: Locale; services: ServicesResponse; workers: readonly WorkerCard[] };

export function HomeView({ locale, services, workers }: HomeViewProps) {
  const messages = getMessages(locale);
  const text = messages.home;
  const tiles = workers.map(toWorkerTile).filter((tile): tile is WorkerTileData => tile !== null);
  return (
    <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-[1200px] px-4 py-12 md:px-8">
      <LandingHero locale={locale} />

      <section id="services" tabIndex={-1} aria-labelledby="services-title" className="mt-12">
        <h2 id="services-title" className="text-2xl font-semibold">{text.servicesTitle}</h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {services.categories.map((category) => (
            <li key={category.id}>
              <Link href={`/workers?category=${encodeURIComponent(category.slug)}`}
                className="flex min-h-11 items-center rounded-md border border-border bg-surface p-4 hover:border-primary hover:text-primary">
                {labelText("categories", category, locale)}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {tiles.length > 0 && (
        <section aria-labelledby="featured-title" className="mt-12">
          <h2 id="featured-title" className="text-2xl font-semibold">{text.featuredTitle}</h2>
          <p className="mt-2 text-sm text-muted">{text.featuredNote}</p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tiles.map((tile) => (
              <li key={tile.id}><WorkerTile worker={tile} locale={locale} labels={messages.workers.tile} /></li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-8 text-sm text-muted">{text.notice}</p>
    </main>
  );
}
