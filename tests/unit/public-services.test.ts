import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CompareView, comparisonOffers, selectComparison } from "@/components/compare-view";
import { ServicesView } from "@/components/services-view";
import { getMessages } from "@/lib/i18n/locale";
import { formatBDT } from "@/lib/format/bdt";
const ids = comparisonOffers.slice(0, 3).map(({ offer }) => offer.id);

describe("services and comparison", () => {
  it.each(["en", "bn"] as const)("renders localized preview and exact prices (%s)", (locale) => {
    const t = getMessages(locale);
    const services = renderToStaticMarkup(createElement(ServicesView, { locale }));
    expect(services).toContain(t.services.preview);
    expect(services).toContain('/workers?category=photography');
    expect(services).toContain(t.catalog.categories.photography);
    const comparison = renderToStaticMarkup(createElement(CompareView, { locale, ids }));
    expect(comparison).toContain(t.compare.preview);
    expect(comparison).toContain(formatBDT(comparisonOffers[0].offer.priceMinor, locale));
    expect(comparison.match(/name="ids"/g)).toHaveLength(6);
  });
  it("preserves requested order and accepts only 2–3 distinct known active offers", () => {
    expect(selectComparison([ids[2], ids[0]])?.map(({ offer }) => offer.id)).toEqual([ids[2], ids[0]]);
    expect(selectComparison(ids)).toHaveLength(3);
    for (const value of [undefined, ids[0], [], [ids[0]], [...ids, ids[0]], [ids[0], ids[0].toUpperCase()], [ids[0], "<script>"], [ids[0], "00000000-0000-4000-8000-000000000000"]]) {
      expect(selectComparison(value)).toBeNull();
    }
  });
  it("renders a safe validation message without echoing a bad query", () => {
    const html = renderToStaticMarkup(createElement(CompareView, { locale: "en", ids: ["<script>", ids[0]] }));
    expect(html).toContain('role="alert"'); expect(html).not.toContain("<script>");
  });
});
