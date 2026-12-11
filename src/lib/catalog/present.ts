import { getMessages, type Locale } from "@/lib/i18n/locale";
import type { PublicLabel, PublicOffer, WorkerCard } from "@/lib/types/catalog";
import type { WorkerTileData } from "@/lib/types/worker-tile";

type LabelGroup = "categories" | "cities";

/** Translated catalog label by slug; falls back to the server-provided name. */
export function labelText(group: LabelGroup, label: PublicLabel, locale: Locale): string {
  const names: Readonly<Record<string, string>> = getMessages(locale).catalog[group];
  return Object.hasOwn(names, label.slug) ? names[label.slug] : label.name;
}

/** Lowest active offer, compared as exact integer poisha. */
export function lowestOffer(offers: readonly PublicOffer[]): PublicOffer | null {
  let best: PublicOffer | null = null;
  for (const offer of offers) {
    if (offer.active && (!best || BigInt(offer.priceMinor) < BigInt(best.priceMinor))) best = offer;
  }
  return best;
}

/** Presentation projection of an API worker card; null when nothing is bookable. */
export function toWorkerTile(card: WorkerCard): WorkerTileData | null {
  const offer = lowestOffer(card.offers);
  const skill = card.skills[0];
  if (!offer || !skill) return null;
  const both = (pick: (locale: Locale) => string) => ({ en: pick("en"), bn: pick("bn") });
  return {
    id: card.id,
    slug: card.slug,
    // Display names are proper nouns from the server; not machine-translated.
    name: { en: card.displayName, bn: card.displayName },
    city: both((locale) => labelText("cities", card.city, locale)),
    service: both((locale) => labelText("categories", skill, locale)),
    priceMinor: offer.priceMinor,
    rating: card.rating,
    reviewCount: card.reviewCount,
    isDemo: card.isDemo,
  };
}
