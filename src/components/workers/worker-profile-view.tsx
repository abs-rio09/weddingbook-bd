import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { labelText } from "@/lib/catalog/present";
import type { MockProfile } from "@/lib/catalog/mock-profile";
import { formatBDT } from "@/lib/format/bdt";
import { formatText } from "@/lib/i18n/catalog-tools";
import { getMessages, type Locale } from "@/lib/i18n/locale";

const tag = (locale: Locale) => (locale === "bn" ? "bn-BD" : "en-BD");

export function WorkerProfileView({ locale, profile }: { locale: Locale; profile: MockProfile }) {
  const messages = getMessages(locale);
  const text = messages.profile;
  const { worker, availability, reviews } = profile;
  const numbers = new Intl.NumberFormat(tag(locale));
  const dates = new Intl.DateTimeFormat(tag(locale), { dateStyle: "full", timeZone: "Asia/Dhaka" });
  const day = (iso: string) => dates.format(new Date(`${iso}T12:00:00+06:00`));
  const bio = worker.isDemo ? text.demoBio : worker.bio;
  return (
    <main id="main" tabIndex={-1} lang={locale} className="mx-auto w-full max-w-[1200px] px-4 py-12 md:px-8">
      <Link href="/workers" className="inline-flex min-h-11 items-center text-primary underline">{text.back}</Link>
      <header className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold">{worker.displayName}</h1>
        {worker.isDemo && <Badge tone="warning">{messages.workers.tile.demo}</Badge>}
      </header>
      <p className="mt-2 text-muted">
        {worker.skills.map((skill) => labelText("categories", skill, locale)).join(", ")} · {labelText("cities", worker.city, locale)}
      </p>
      <p className="mt-1 text-sm text-muted">
        {worker.rating === null || worker.reviewCount === 0 ? text.noReviews
          : `${formatText(text.ratingOf, { rating: numbers.format(worker.rating) })} · ${messages.workers.tile.reviews}: ${numbers.format(worker.reviewCount)}`}
      </p>
      <p className="mt-4 max-w-prose">{bio}</p>

      <section aria-labelledby="gallery-title" className="mt-10">
        <h2 id="gallery-title" className="text-2xl font-semibold">{text.gallery}</h2>
        {worker.media.length === 0 ? <p className="mt-2 text-muted">{text.noMedia}</p> : (
          <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
            {[...worker.media].sort((a, b) => a.sortOrder - b.sortOrder).map((media) => (
              // Approved, server-validated media URLs only; no remote image optimizer configured.
              // eslint-disable-next-line @next/next/no-img-element
              <li key={media.id}><img src={media.url} alt={media.altText} loading="lazy" className="aspect-square w-full rounded-md object-cover" /></li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="services-title" className="mt-10">
        <h2 id="services-title" className="text-2xl font-semibold">{text.services}</h2>
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {worker.offers.filter((offer) => offer.active).map((offer) => (
            <li key={offer.id}>
              <Card className="flex h-full flex-col gap-2">
                <h3 className="text-lg font-semibold">{offer.title}</h3>
                <p className="text-muted">{offer.description}</p>
                {offer.durationText && <p className="text-sm">{text.duration}: {offer.durationText}</p>}
                {offer.inclusions.length > 0 && <p className="text-sm">{text.includes}: {offer.inclusions.join(", ")}</p>}
                {offer.exclusions.length > 0 && <p className="text-sm">{text.excludes}: {offer.exclusions.join(", ")}</p>}
                <p className="mt-auto text-xl font-semibold text-primary">{formatBDT(offer.priceMinor, locale)}</p>
                <p className="text-sm">{text.advance}: {formatBDT(offer.estimatedAdvanceMinor, locale)}</p>
                <Link href={`/checkout/${encodeURIComponent(offer.id)}`}
                  className="inline-flex min-h-11 items-center justify-center rounded-sm bg-primary px-4 py-2 font-medium text-surface">
                  {text.book}<span className="sr-only"> — {offer.title}</span>
                </Link>
              </Card>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted">{text.bookNote}</p>
      </section>

      <section aria-labelledby="availability-title" className="mt-10">
        <h2 id="availability-title" className="text-2xl font-semibold">{text.availability}</h2>
        <p className="mt-2 text-sm text-muted">{text.availabilityNote}</p>
        {availability.dates.length === 0 ? <p className="mt-2">{text.noDates}</p> : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {availability.dates.map((entry) => (
              <li key={entry.date} className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface p-3">
                <time dateTime={entry.date}>{day(entry.date)}</time>
                <Badge tone={entry.available ? "success" : "neutral"}>{entry.available ? text.available : text.unavailable}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="reviews-title" className="mt-10">
        <h2 id="reviews-title" className="text-2xl font-semibold">{text.reviews}</h2>
        {reviews.items.length === 0 ? <p className="mt-2 text-muted">{text.noReviews}</p> : (
          <ul className="mt-4 space-y-3">
            {reviews.items.map((review) => (
              <li key={review.id} className="rounded-md border border-border bg-surface p-4">
                <p className="font-medium">{formatText(text.ratingOf, { rating: numbers.format(review.rating) })}</p>
                {review.comment && <p className="mt-1">{review.comment}</p>}
                <time dateTime={review.createdAt} className="mt-1 block text-sm text-muted">
                  {new Intl.DateTimeFormat(tag(locale), { dateStyle: "medium", timeZone: "Asia/Dhaka" }).format(new Date(review.createdAt))}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
