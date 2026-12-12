import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { WorkerSearchView } from "@/components/workers/worker-search-view";
import { runWorkerSearch, toQuery, toSearchable } from "@/lib/catalog/search";
import { getMessages } from "@/lib/i18n/locale";
import { mockServices, mockWorkersPage } from "@/lib/mocks/catalog";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/workers", useSearchParams: () => new URLSearchParams() }));

const workers = toSearchable(mockWorkersPage.items, { "ayaan-photography-1": ["2027-01-15"] });
const render = (locale: "en" | "bn", search = "") =>
  renderToStaticMarkup(createElement(WorkerSearchView, { locale, query: new URLSearchParams(search), services: mockServices, workers }));

describe("worker search data", () => {
  it("builds repeated query values so duplicates are rejected", () => {
    expect(toQuery({ city: ["dhaka", "sylhet"], sort: "price_asc", x: undefined }).toString()).toBe("city=dhaka&city=sylhet&sort=price_asc");
    expect(runWorkerSearch(toQuery({ city: ["dhaka", "sylhet"] }), mockServices, workers)).toEqual({ ok: false, errors: { city: "duplicate" } });
  });
  it("accepts every mock city and filters by category, date and budget", () => {
    const sylhet = runWorkerSearch(new URLSearchParams("city=sylhet"), mockServices, workers);
    expect(sylhet.ok && sylhet.items.map((w) => w.card.slug)).toEqual(["rafiq-makeup-3"]);
    const dated = runWorkerSearch(new URLSearchParams("date=2027-01-15"), mockServices, workers);
    expect(dated.ok && dated.total).toBe(1);
    const budget = runWorkerSearch(new URLSearchParams("maxPrice=৮৮০০&sort=price_desc"), mockServices, workers);
    expect(budget.ok && budget.items.map((w) => w.priceMinor)).toEqual(["850000"]);
  });
  it("sorts by exact price", () => {
    const sorted = runWorkerSearch(new URLSearchParams("sort=price_desc"), mockServices, workers);
    expect(sorted.ok && sorted.items.map((w) => w.priceMinor)).toEqual(["950000", "900000", "850000"]);
  });
});

describe("worker search page", () => {
  it.each(["en", "bn"] as const)("renders a labelled GET form and %s results", (locale) => {
    const text = getMessages(locale).workers.search;
    const html = render(locale);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toMatch(/<form(?=[^>]*action="\/workers")(?=[^>]*method="get")/);
    for (const id of ["city", "category", "date", "minPrice", "maxPrice", "sort"]) expect(html).toContain(`for="${id}"`);
    expect(html).toContain(text.sorts.price_asc);
    expect(html.match(/<article/g)).toHaveLength(3);
  });
  it("keeps submitted values and shows associated field errors", () => {
    const html = render("en", "minPrice=500&maxPrice=100&category=nope");
    expect(html).toContain('value="500"');
    expect(html).toContain('id="maxPrice-error"');
    expect(html).toContain('id="category-error"');
    expect(html).toContain('role="alert"');
    expect(html).not.toContain("<article");
  });
  it("shows the localized empty state when nothing matches", () => {
    const html = render("bn", "city=rajshahi");
    expect(html).toContain('id="no-workers-title"');
    expect(html).toContain('lang="bn"');
    expect(html).toContain('href="/workers"');
  });
});
