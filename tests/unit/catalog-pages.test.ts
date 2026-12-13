import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockAvailability, mockReviewsPage, mockServices, mockWorkerDetail, mockWorkersPage } from "@/lib/mocks/catalog";
import type { CatalogRepository } from "@/server/catalog/repository";

vi.mock("server-only", () => ({}));
const getCatalog = vi.fn<() => CatalogRepository | null>();
vi.mock("@/server/catalog", () => ({ getCatalog: () => getCatalog() }));

const { dhakaToday, loadCheckout, loadWorkerProfile, loadWorkerSearch, toLiveSearchable, MAX_SEARCH_WORKERS } = await import(
  "@/server/catalog/pages"
);

function repo(over: Partial<CatalogRepository> = {}): CatalogRepository {
  return {
    listServices: vi.fn(async () => mockServices),
    listWorkers: vi.fn(async () => ({ items: mockWorkersPage.items, nextCursor: null })),
    getWorker: vi.fn(async () => mockWorkerDetail),
    getAvailability: vi.fn(async () => mockAvailability),
    listReviews: vi.fn(async () => mockReviewsPage),
    ...over,
  };
}
const card = mockWorkersPage.items[0];
const city = mockServices.cities[0].slug;
const category = mockServices.categories[0].slug;

beforeEach(() => getCatalog.mockReset());

describe("catalogue page data (B06-08)", () => {
  it("falls back to fictional mocks without a read pool", async () => {
    getCatalog.mockReturnValue(null);
    const search = await loadWorkerSearch(new URLSearchParams());
    expect(search.source).toBe("mock");
    expect(search.workers.length).toBeGreaterThan(0);
    const profile = await loadWorkerProfile(mockWorkerDetail.slug, new Date());
    expect(profile?.source).toBe("mock");
    expect(await loadWorkerProfile("no-such-worker", new Date())).toBeNull();
  });

  it("passes validated filters to API-02 and keeps server-filtered cards", async () => {
    const catalog = repo();
    getCatalog.mockReturnValue(catalog);
    const query = new URLSearchParams({ city, category, date: "2027-03-01", sort: "price_asc", maxPrice: "50000" });
    const search = await loadWorkerSearch(query);
    expect(search.source).toBe("live");
    expect(catalog.listWorkers).toHaveBeenCalledWith({ city, category, date: "2027-03-01", cursor: undefined, limit: 50 });
    expect(search.workers.every((w) => w.category === category && w.availableDates.includes("2027-03-01"))).toBe(true);
  });

  it("never sends invalid filters to the database", async () => {
    const catalog = repo();
    getCatalog.mockReturnValue(catalog);
    const search = await loadWorkerSearch(new URLSearchParams({ date: "2027-02-30" }));
    expect(search.workers).toEqual([]);
    expect(catalog.listWorkers).not.toHaveBeenCalled();
  });

  it("follows cursors up to the bound", async () => {
    const listWorkers = vi.fn(async () => ({ items: Array(50).fill(card), nextCursor: "next" }));
    getCatalog.mockReturnValue(repo({ listWorkers }));
    const search = await loadWorkerSearch(new URLSearchParams());
    expect(listWorkers).toHaveBeenCalledTimes(MAX_SEARCH_WORKERS / 50);
    expect(listWorkers).toHaveBeenLastCalledWith({ cursor: "next", limit: 50 });
    expect(search.workers).toHaveLength(MAX_SEARCH_WORKERS);
  });

  it("reads 90 days of availability from today in Dhaka", async () => {
    const catalog = repo();
    getCatalog.mockReturnValue(catalog);
    // 2027-01-31 20:00 UTC is already 2027-02-01 in Dhaka.
    const profile = await loadWorkerProfile(mockWorkerDetail.slug, new Date("2027-01-31T20:00:00Z"));
    expect(profile?.source).toBe("live");
    expect(catalog.getAvailability).toHaveBeenCalledWith(mockWorkerDetail.id, "2027-02-01", "2027-05-01");
    expect(catalog.listReviews).toHaveBeenCalledWith(mockWorkerDetail.id);
  });

  it("answers not found for unknown or out-of-range slugs", async () => {
    const catalog = repo({ getWorker: vi.fn(async () => null) });
    getCatalog.mockReturnValue(catalog);
    expect(await loadWorkerProfile("missing", new Date())).toBeNull();
    expect(await loadWorkerProfile("x".repeat(121), new Date())).toBeNull();
    expect(catalog.getWorker).toHaveBeenCalledTimes(1);
  });

  it("projects live cards without inventing dates", () => {
    const [item] = toLiveSearchable([card], {});
    expect(item.availableDates).toEqual([]);
    expect(dhakaToday(new Date("2027-01-01T17:59:00Z"))).toBe("2027-01-01");
    expect(dhakaToday(new Date("2027-01-01T18:00:00Z"))).toBe("2027-01-02");
  });

  it("finds a live checkout offer with its worker city and open dates only", async () => {
    getCatalog.mockReturnValue(null);
    expect((await loadCheckout(mockWorkerDetail.offers[0].id, new Date()))?.source).toBe("mock");
    const catalog = repo({ listWorkers: vi.fn(async () => ({ items: [mockWorkerDetail], nextCursor: null })) });
    getCatalog.mockReturnValue(catalog);
    const data = await loadCheckout(mockWorkerDetail.offers[0].id, new Date());
    expect(data?.source).toBe("live");
    expect(data?.eventCityId).toBe(mockWorkerDetail.city.id);
    expect(data?.context.dates).toEqual(mockAvailability.dates.filter((d) => d.available).map((d) => d.date));
    expect(await loadCheckout("not-a-uuid", new Date())).toBeNull();
    expect(await loadCheckout("99999999-9999-4999-8999-999999999999", new Date())).toBeNull();
  });
});
