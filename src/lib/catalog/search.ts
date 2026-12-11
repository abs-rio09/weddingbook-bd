import { lowestOffer } from "@/lib/catalog/present";
import { readSearch, searchPreviews, type PreviewSearchItem } from "@/lib/search/preview-search";
import type { ServicesResponse, WorkerCard } from "@/lib/types/catalog";

export type SearchableWorker = PreviewSearchItem & { card: WorkerCard };

/** Mock-only projection: one category per worker (first skill), lowest active price. */
export function toSearchable(cards: readonly WorkerCard[], datesBySlug: Readonly<Record<string, readonly string[]>>) {
  return cards.flatMap((card): SearchableWorker[] => {
    const offer = lowestOffer(card.offers);
    if (!offer || !card.skills[0]) return [];
    return [{ id: card.id, card, city: card.city.slug, category: card.skills[0].slug, priceMinor: offer.priceMinor,
      rating: card.rating, availableDates: datesBySlug[card.slug] ?? [] }];
  });
}

type QueryInput = Record<string, string | string[] | undefined>;

export function toQuery(input: QueryInput): URLSearchParams {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) query.append(key, item);
  }
  return query;
}

export function runWorkerSearch(query: URLSearchParams, services: ServicesResponse, workers: readonly SearchableWorker[]) {
  const parsed = readSearch(query, services.categories.map((c) => c.slug), services.cities.map((c) => c.slug));
  if (!parsed.ok) return { ok: false as const, errors: parsed.errors };
  return { ok: true as const, filters: parsed.filters, ...searchPreviews(workers, parsed.filters) };
}
