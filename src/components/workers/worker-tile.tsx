import Link from "next/link";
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
    <article lang={locale} aria-labelledby={titleId} className="flex h-full flex-col gap-3 rounded-md border border-border bg-surface p-4 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <div aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-ivory text-2xl text-primary">{Array.from(name)[0]}</div>
        {worker.isDemo && <span className="rounded-full border border-warning px-2 py-1 text-sm text-warning">{labels.demo}</span>}
      </div>
      <Heading id={titleId} className="text-lg font-semibold">{name}</Heading>
      <p className="text-sm text-muted">{worker.service[locale]} · {worker.city[locale]}</p>
      <p className="text-sm text-muted">
        {worker.rating === null || worker.reviewCount === 0 ? labels.noReviews :
          <>{labels.rating}: {numbers.format(worker.rating)} / {numbers.format(5)} · {labels.reviews}: {numbers.format(worker.reviewCount)}</>}
      </p>
      <p className="mt-auto text-sm">{labels.from} <strong className="whitespace-nowrap text-lg text-primary">{formatBDT(worker.priceMinor, locale)}</strong></p>
      <Link href={`/workers/${encodeURIComponent(worker.slug)}`} className="inline-flex min-h-11 items-center justify-center rounded-sm border border-primary px-3 py-2 font-medium text-primary hover:bg-ivory">
        {labels.viewProfile}<span className="sr-only"> — {name}</span>
      </Link>
    </article>
  );
}
