import "server-only";
import { findMockCheckout, type CheckoutContext } from "@/lib/catalog/mock-checkout";
import { findMockProfile, type MockProfile } from "@/lib/catalog/mock-profile";
import { toSearchable, type SearchableWorker } from "@/lib/catalog/search";
import { mockAvailability, mockServices, mockWorkerDetail, mockWorkersPage } from "@/lib/mocks/catalog";
import { readSearch } from "@/lib/search/preview-search";
import type { ServicesResponse, WorkerCard } from "@/lib/types/catalog";
import { getCatalog } from "@/server/catalog";
import type { CatalogRepository } from "@/server/catalog/repository";

/**
 * Page data for the public catalogue (B06-08).
 * With WB_DB_READ_URL set, pages read the real catalogue through the API-01..04/63 routines.
 * Without it (CI, design preview) they fall back to the fictional mocks, and `source` says so.
 */
export type CatalogSource = "live" | "mock";

/** Upper bound on workers read for one search page: the page view paginates in memory. */
export const MAX_SEARCH_WORKERS = 200;
const PAGE_LIMIT = 50;
/** API-04 accepts at most this many days; matches the booking horizon. */
export const AVAILABILITY_DAYS = 90;

export type WorkerSearchData = { source: CatalogSource; services: ServicesResponse; workers: SearchableWorker[] };
export type WorkerProfileData = MockProfile & { source: CatalogSource };

function mockSearch(): WorkerSearchData {
  const workers = toSearchable(mockWorkersPage.items, {
    [mockWorkerDetail.slug]: mockAvailability.dates.filter((d) => d.available).map((d) => d.date),
  });
  return { source: "mock", services: mockServices, workers };
}

/**
 * Server-filtered cards become searchable items that the in-memory search keeps:
 * the requested category and date were already applied by API-02, so they are copied
 * onto each card instead of being guessed from its first skill.
 */
export function toLiveSearchable(cards: readonly WorkerCard[], filters: { category?: string; date?: string }) {
  return toSearchable(cards, {}).map((item) => ({
    ...item,
    category: filters.category ?? item.category,
    availableDates: filters.date ? [filters.date] : [],
  }));
}

async function readAllWorkers(catalog: CatalogRepository, filters: { city?: string; category?: string; date?: string }) {
  const cards: WorkerCard[] = [];
  let cursor: string | undefined;
  do {
    const page = await catalog.listWorkers({ ...filters, cursor, limit: PAGE_LIMIT });
    cards.push(...page.items);
    cursor = page.nextCursor ?? undefined;
  } while (cursor && cards.length < MAX_SEARCH_WORKERS);
  return cards.slice(0, MAX_SEARCH_WORKERS);
}

export async function loadWorkerSearch(query: URLSearchParams): Promise<WorkerSearchData> {
  const catalog = getCatalog();
  if (!catalog) return mockSearch();
  const services = await catalog.listServices();
  const parsed = readSearch(query, services.categories.map((c) => c.slug), services.cities.map((c) => c.slug));
  // Invalid filters never reach the database; the view shows the field errors.
  if (!parsed.ok) return { source: "live", services, workers: [] };
  const { city, category, date } = parsed.filters;
  const cards = await readAllWorkers(catalog, { city, category, date });
  return { source: "live", services, workers: toLiveSearchable(cards, { category, date }) };
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Today in Asia/Dhaka (UTC+6, no DST) as YYYY-MM-DD. */
export function dhakaToday(now: Date): string {
  return new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** null means not found (unknown or unpublished worker). */
export async function loadWorkerProfile(slug: string, now: Date): Promise<WorkerProfileData | null> {
  const catalog = getCatalog();
  if (!catalog) {
    const profile = findMockProfile(slug);
    return profile && { ...profile, source: "mock" };
  }
  // Out-of-range slugs are not found, never a 500.
  if (slug.length < 1 || slug.length > 120) return null;
  const worker = await catalog.getWorker(slug);
  if (!worker) return null;
  const from = dhakaToday(now);
  const [availability, reviews] = await Promise.all([
    catalog.getAvailability(worker.id, from, addDays(from, AVAILABILITY_DAYS - 1)),
    catalog.listReviews(worker.id),
  ]);
  return {
    source: "live",
    worker,
    availability: availability ?? { dates: [] },
    reviews: reviews ?? { items: [], nextCursor: null },
  };
}

export type CheckoutData = { source: CatalogSource; context: CheckoutContext; eventCityId: string | null };

/**
 * Offer, worker and open dates for /checkout/[offerId]. There is no offer-by-id read API,
 * so the live path finds the active offer among the published workers (same 200 bound).
 * The quote and booking APIs recheck price, version and availability on the server.
 */
export async function loadCheckout(offerId: string, now: Date): Promise<CheckoutData | null> {
  const catalog = getCatalog();
  if (!catalog) {
    const context = findMockCheckout(offerId);
    return context && { source: "mock", context, eventCityId: null };
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(offerId)) return null;
  const card = (await readAllWorkers(catalog, {})).find((w) => w.offers.some((o) => o.id === offerId && o.active));
  const profile = card ? await loadWorkerProfile(card.slug, now) : null;
  const offer = profile?.worker.offers.find((o) => o.id === offerId && o.active);
  if (!profile || !offer) return null;
  const dates = profile.availability.dates.filter((d) => d.available).map((d) => d.date);
  return { source: "live", context: { offer, worker: profile.worker, dates }, eventCityId: profile.worker.city.id };
}
