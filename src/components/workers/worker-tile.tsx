import Link from "next/link";
import { buttonClass } from "@/components/ui/button-class";
import { formatBDT, type MoneyLocale } from "@/lib/format/bdt";
import type { WorkerTileData } from "@/lib/types/worker-tile";

type WorkerTileProps = {
  worker: WorkerTileData;
  locale: MoneyLocale;
  headingLevel?: 2 | 3;
  labels: { from: string; viewProfile: string; demo: string; noReviews: string; rating: string; reviews: string };
};

export function WorkerTile({ worker, locale, labels, headingLevel = 3 }: WorkerTileProps) {
  const name = worker.name[locale];
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const titleId = `worker-${worker.id}-title`;
  const numbers = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD");
  return (
    <article lang={locale} aria-labelledby={titleId} className="panel flex h-full flex-col gap-3 p-4 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <div aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-gradient-to-b from-velvet-light to-velvet font-display text-3xl text-gold-light ring-2 ring-gold ring-offset-4 ring-offset-surface">{Array.from(name)[0]}</div>
        {worker.isDemo && <span className="rounded-full border border-warning px-2 py-1 text-sm text-warning">{labels.demo}</span>}
      </div>
      <Heading id={titleId} className="text-lg font-semibold">{name}</Heading>
      <p className="text-sm text-muted">{worker.service[locale]} · {worker.city[locale]}</p>
      <p className="text-sm text-muted">
        {worker.rating === null || worker.reviewCount === 0 ? labels.noReviews :
          <>{labels.rating}: {numbers.format(worker.rating)} / {numbers.format(5)} · {labels.reviews}: {numbers.format(worker.reviewCount)}</>}
      </p>
      <p className="mt-auto text-sm">{labels.from} <strong className="whitespace-nowrap text-lg text-primary">{formatBDT(worker.priceMinor, locale)}</strong></p>
      <Link href={`/workers/${encodeURIComponent(worker.slug)}`} className={buttonClass("secondary")}>
        {labels.viewProfile}<span className="sr-only"> — {name}</span>
      </Link>
    </article>
  );
}
