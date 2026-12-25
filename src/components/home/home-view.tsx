import Link from "next/link";
import { Alpona, ServiceIcon } from "@/components/home/ornaments";
import { Tilt } from "@/components/home/tilt";
import { LandingHero } from "@/components/landing-hero";
import { buttonClass } from "@/components/ui/button-class";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { WorkerTile } from "@/components/workers/worker-tile";
import { labelText, toWorkerTile } from "@/lib/catalog/present";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import type { ServicesResponse, WorkerCard } from "@/lib/types/catalog";
import type { WorkerTileData } from "@/lib/types/worker-tile";

type HomeViewProps = { locale: Locale; services: ServicesResponse; workers: readonly WorkerCard[] };

const steps = ["choose", "date", "verify", "pay"] as const;
const promises = ["payment", "privacy", "cancel"] as const;

export function HomeView({ locale, services, workers }: HomeViewProps) {
  const messages = getMessages(locale);
  const text = messages.home;
  const more = messages.homeV2;
  const numbers = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD");
  const tiles = workers.map(toWorkerTile).filter((tile): tile is WorkerTileData => tile !== null);
  return (
    <main id="main" tabIndex={-1} lang={locale} className="home">
      <LandingHero locale={locale}>
        <form method="get" action="/workers" aria-labelledby="search-title" className="hero-search off-velvet">
          <h2 id="search-title" className="font-display text-2xl font-semibold text-primary">{more.searchTitle}</h2>
          <Select id="hero-category" name="category" label={more.service} defaultValue="">
            <option value="">{more.any}</option>
            {services.categories.map((c) => <option key={c.id} value={c.slug}>{labelText("categories", c, locale)}</option>)}
          </Select>
          <Select id="hero-city" name="city" label={more.city} defaultValue="">
            <option value="">{more.any}</option>
            {services.cities.map((c) => <option key={c.id} value={c.slug}>{labelText("cities", c, locale)}</option>)}
          </Select>
          <Button type="submit" className="px-8">{more.search}</Button>
        </form>
      </LandingHero>

      <section id="services" tabIndex={-1} aria-labelledby="services-title" className="home-section">
        <h2 id="services-title" className="home-title">{text.servicesTitle}</h2>
        <p className="mt-2 max-w-prose text-lg text-muted">{more.servicesIntro}</p>
        <ul className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
          {services.categories.map((category) => (
            <li key={category.id} className="reveal">
              <Tilt className="h-full">
                <Link href={`/workers?category=${encodeURIComponent(category.slug)}`} className={`arch arch-${category.slug}`}>
                  <span className="arch-icon"><ServiceIcon slug={category.slug} /></span>
                  <span className="arch-name">{labelText("categories", category, locale)}</span>
                </Link>
              </Tilt>
            </li>
          ))}
        </ul>
      </section>

      <section id="how" tabIndex={-1} aria-labelledby="how-title" className="home-band">
        <div className="home-section">
          <h2 id="how-title" className="home-title">{more.howTitle}</h2>
          <ol className="steps">
            {steps.map((key, index) => (
              <li key={key}>
                <span aria-hidden="true" className="step-number">{numbers.format(index + 1)}</span>
                <h3 className="mt-4 text-xl font-semibold">{more.steps[key].title}</h3>
                <p className="mt-1 text-muted">{more.steps[key].body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {tiles.length > 0 && (
        <section aria-labelledby="featured-title" className="home-section">
          <h2 id="featured-title" className="home-title">{text.featuredTitle}</h2>
          <p className="mt-2 max-w-prose text-muted">{text.featuredNote}</p>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tiles.map((tile) => (
              <li key={tile.id} className="reveal"><Tilt className="h-full"><WorkerTile worker={tile} locale={locale} labels={messages.workers.tile} /></Tilt></li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="trust-title" className="home-section trust">
        <h2 id="trust-title" className="home-title">{more.trustTitle}</h2>
        <ul>
          {promises.map((key) => (
            <li key={key}>
              <h3 className="text-xl font-semibold text-primary">{more.trust[key].title}</h3>
              <p className="mt-1 max-w-prose text-muted">{more.trust[key].body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="closing-title" className="closing on-velvet">
        <Alpona className="closing-alpona" />
        <h2 id="closing-title" className="home-title text-surface">{more.closingTitle}</h2>
        <Link href="/workers" className={buttonClass("gold", "mt-8 px-8 text-lg")}>{more.closingCta}</Link>
      </section>

      <p className="mx-auto max-w-[1200px] px-4 py-6 text-sm text-muted md:px-8">{text.notice}</p>
    </main>
  );
}
