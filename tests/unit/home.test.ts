import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import bn from "../../messages/bn.json";
import { HomeView } from "@/components/home/home-view";
import { labelText, lowestOffer, toWorkerTile } from "@/lib/catalog/present";
import { compareCatalogs } from "@/lib/i18n/catalog-tools";
import { formatBDT } from "@/lib/format/bdt";
import { getMessages } from "@/lib/i18n/locale";
import { mockServices, mockWorkersPage } from "@/lib/mocks/catalog";

const render = (locale: "en" | "bn", workers = mockWorkersPage.items) =>
  renderToStaticMarkup(createElement(HomeView, { locale, services: mockServices, workers }));

describe("message catalogs", () => {
  it("have identical keys and placeholders in both locales", () => {
    expect(compareCatalogs(en, bn)).toEqual([]);
  });
  it("translate every mock category and city slug", () => {
    for (const locale of ["en", "bn"] as const) {
      const catalog = getMessages(locale).catalog;
      for (const category of mockServices.categories) expect(Object.hasOwn(catalog.categories, category.slug)).toBe(true);
      for (const city of mockServices.cities) expect(Object.hasOwn(catalog.cities, city.slug)).toBe(true);
    }
  });
  it("falls back to the server name for an unknown slug", () => {
    expect(labelText("cities", { id: "x", slug: "khulna", name: "Khulna" }, "bn")).toBe("Khulna");
  });
});

describe("catalog presentation", () => {
  it("picks the lowest active offer by exact poisha", () => {
    const [first, second] = mockWorkersPage.items[0].offers;
    expect(lowestOffer([second, first])?.id).toBe(first.id);
    expect(lowestOffer([{ ...first, active: false }, second])?.id).toBe(second.id);
    expect(lowestOffer([])).toBeNull();
  });
  it("maps a worker card to a translated tile and skips unbookable cards", () => {
    const card = mockWorkersPage.items[0];
    const tile = toWorkerTile(card)!;
    expect(tile.city).toEqual({ en: "Dhaka", bn: "ঢাকা" });
    expect(tile.service.bn).toBe("ফটোগ্রাফি");
    expect(tile.priceMinor).toBe("850000");
    expect(toWorkerTile({ ...card, offers: [] })).toBeNull();
  });
});

describe("home page", () => {
  it.each(["en", "bn"] as const)("renders complete %s copy with one h1 and a skip target", (locale) => {
    const text = getMessages(locale).home;
    const html = render(locale);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain(`id="main" tabindex="-1" lang="${locale}"`);
    expect(html).toContain('id="services"');
    for (const value of [text.servicesTitle, text.featuredTitle, text.featuredNote, text.notice]) expect(html).toContain(value);
    for (const category of mockServices.categories) expect(html).toContain(labelText("categories", category, locale));
  });
  it("labels fictional workers and shows exact BDT prices", () => {
    const html = render("bn");
    expect(html.match(/>কাল্পনিক নমুনা</g)).toHaveLength(mockWorkersPage.items.length);
    expect(html).toContain(formatBDT("850000", "bn"));
    expect(html).toContain('href="/workers/ayaan-photography-1"');
    expect(html).not.toContain("<img");
  });
  it("omits the featured section when no worker is bookable", () => {
    expect(render("en", [])).not.toContain("featured-title");
  });
});
