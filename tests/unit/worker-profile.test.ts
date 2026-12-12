import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WorkerProfileView } from "@/components/workers/worker-profile-view";
import { findMockProfile } from "@/lib/catalog/mock-profile";
import { formatBDT } from "@/lib/format/bdt";
import { getMessages } from "@/lib/i18n/locale";
import { mockWorkerDetail } from "@/lib/mocks/catalog";

const render = (locale: "en" | "bn", profile = findMockProfile("ayaan-photography-1")!) =>
  renderToStaticMarkup(createElement(WorkerProfileView, { locale, profile }));

describe("mock profile lookup", () => {
  it("returns the detail mock, card-based demos without dates, and null for unknown slugs", () => {
    expect(findMockProfile(mockWorkerDetail.slug)?.availability.dates).toHaveLength(4);
    const card = findMockProfile("rafiq-makeup-3")!;
    expect(card.worker.media).toEqual([]);
    expect(card.availability.dates).toEqual([]);
    expect(findMockProfile("../admin")).toBeNull();
  });
});

describe("worker profile page", () => {
  it.each(["en", "bn"] as const)("renders %s sections with one h1", (locale) => {
    const text = getMessages(locale).profile;
    const html = render(locale);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    for (const title of [text.gallery, text.services, text.availability, text.reviews]) expect(html).toContain(title);
    expect(html).toContain(text.noMedia);
    expect(html).toContain(text.noReviews);
    expect(html).toContain(text.demoBio);
  });
  it("shows exact offer prices, the 30% advance and booking links per offer", () => {
    const html = render("bn");
    expect(html).toContain(formatBDT("850000", "bn"));
    expect(html).toContain(formatBDT("255000", "bn"));
    expect(html).toContain(`href="/checkout/${mockWorkerDetail.offers[0].id}"`);
    expect(html.match(/href="\/checkout\//g)).toHaveLength(2);
  });
  it("labels each mock date with text and a machine-readable date", () => {
    const html = render("en");
    expect(html).toMatch(/datetime="2027-01-16"/i);
    expect(html.match(/>Available</g)).toHaveLength(3);
    expect(html.match(/>Not available</g)).toHaveLength(1);
  });
  it("hides inactive offers and renders approved media with alt text", () => {
    const base = findMockProfile("ayaan-photography-1")!;
    const worker = { ...base.worker, isDemo: false, offers: [{ ...base.worker.offers[0], active: false }, base.worker.offers[1]],
      media: [{ id: "m1", url: "https://example.test/a.jpg", altText: "Demo stage", sortOrder: 0 }] };
    const html = render("en", { ...base, worker });
    expect(html.match(/href="\/checkout\//g)).toHaveLength(1);
    expect(html).toContain('alt="Demo stage"');
    expect(html).toContain(base.worker.bio);
  });
});
