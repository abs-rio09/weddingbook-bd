import { describe, expect, it } from "vitest";
import { isCalendarDate, parseBudget, readSearch, searchPreviews, type SearchFilters } from "@/lib/search/preview-search";

const defaults = (extra: Partial<SearchFilters> = {}): SearchFilters => ({ sort: "recommended", page: 1, ...extra });
const items = [
  { id: "b", city: "chattogram", category: "photo", priceMinor: "20000", rating: 4.5, availableDates: ["2027-01-10"] },
  { id: "a", city: "dhaka", category: "photo", priceMinor: "10000", rating: null, availableDates: ["2027-01-10"] },
  { id: "c", city: "dhaka", category: "design", priceMinor: "30000", rating: 5, availableDates: [] },
] as const;

describe("public UI query parsing", () => {
  it("converts English/Bangla budgets exactly", () => {
    expect(parseBudget("১২৩.৪৫")).toBe("12345");
    expect(parseBudget(" 0.01 ")).toBe("1");
    expect(parseBudget("92233720368547758.07")).toBe("9223372036854775807");
  });
  it.each(["1e3", "-1", "01", "1,000", "1.234", "Infinity", "92233720368547758.08"])("rejects malformed/overflow budget %s", (value) => {
    expect(() => parseBudget(value)).toThrow();
  });
  it("validates actual dates, including leap years", () => {
    expect(isCalendarDate("2028-02-29")).toBe(true);
    for (const value of ["2027-02-29", "2027-13-01", "2027-2-01", "0000-01-01", "2027-04-31"]) expect(isCalendarDate(value)).toBe(false);
  });
  it("accepts empty filters and explicit supported choices", () => {
    expect(readSearch(new URLSearchParams(), ["photo"]).ok).toBe(true);
    const result = readSearch(new URLSearchParams("city=dhaka&category=photo&date=2027-01-10&minPrice=50&maxPrice=100&sort=price_asc&page=2"), ["photo"]);
    expect(result).toMatchObject({ ok: true, filters: { city: "dhaka", category: "photo", minPriceMinor: "5000", maxPriceMinor: "10000", page: 2 } });
  });
  it.each(["city=other", "category=unknown", "date=2027-02-30", "page=0", "page=1.5", "page=100000", "sort=unsafe", "minPrice=200&maxPrice=100"])("rejects invalid filters %s", (value) => {
    expect(readSearch(new URLSearchParams(value), ["photo"]).ok).toBe(false);
  });
  it("rejects ambiguous repeated fields", () => {
    expect(readSearch(new URLSearchParams("city=dhaka&city=chattogram"), [])).toEqual({ ok: false, errors: { city: "duplicate" } });
  });
});

describe("mock filtering and pagination", () => {
  it("combines city, category, date and budget without modifying input", () => {
    const before = JSON.stringify(items);
    const result = searchPreviews(items, defaults({ city: "dhaka", category: "photo", date: "2027-01-10", maxPriceMinor: "10000" }));
    expect(result.items.map((item) => item.id)).toEqual(["a"]);
    expect(JSON.stringify(items)).toBe(before);
  });
  it("keeps recommended order, price order and unrated items last", () => {
    expect(searchPreviews(items, defaults()).items.map((item) => item.id)).toEqual(["b", "a", "c"]);
    expect(searchPreviews(items, defaults({ sort: "price_asc" })).items.map((item) => item.id)).toEqual(["a", "b", "c"]);
    expect(searchPreviews(items, defaults({ sort: "rating_desc" })).items.map((item) => item.id)).toEqual(["c", "b", "a"]);
  });
  it("sorts large integer prices exactly and breaks ties deterministically", () => {
    const large = [{ ...items[0], priceMinor: "9007199254740993" }, { ...items[1], priceMinor: "9007199254740992" }];
    expect(searchPreviews(large, defaults({ sort: "price_desc" })).items.map((item) => item.id)).toEqual(["b", "a"]);
    expect(searchPreviews(items.map((item) => ({ ...item, priceMinor: "100" })), defaults({ sort: "price_asc" })).items.map((item) => item.id)).toEqual(["a", "b", "c"]);
  });
  it("clamps stale pages and represents empty results without an invalid page", () => {
    expect(searchPreviews(items, defaults({ page: 99 }), 2)).toMatchObject({ page: 2, pageCount: 2, total: 3 });
    expect(searchPreviews(items, defaults({ date: "2027-01-11" }))).toEqual({ items: [], total: 0, page: 1, pageCount: 1 });
  });
  it.each([0, 51, 1.5, NaN])("rejects invalid page size %s", (size) => {
    expect(() => searchPreviews(items, defaults(), size)).toThrow(RangeError);
  });
});
