import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WorkerTile } from "@/components/workers/worker-tile";
import { mockWorkerTiles } from "@/lib/mocks/worker-tiles";
import { formatBDT } from "@/lib/format/bdt";

const labels = {
  en: { from: "From", viewProfile: "View profile", demo: "Fictional demo", noReviews: "No reviews", rating: "Rating", reviews: "Reviews" },
  bn: { from: "শুরু", viewProfile: "প্রোফাইল দেখুন", demo: "কাল্পনিক নমুনা", noReviews: "মতামত নেই", rating: "রেটিং", reviews: "মতামত" },
};

describe("worker presentation", () => {
  it("keeps fixtures explicitly fictional, unique and unrated", () => {
    expect(new Set(mockWorkerTiles.map((worker) => worker.slug)).size).toBe(mockWorkerTiles.length);
    for (const worker of mockWorkerTiles) {
      expect(worker.isDemo).toBe(true);
      expect(worker.name.en).toMatch(/^Demo /);
      expect(worker.rating).toBeNull();
      expect(worker.reviewCount).toBe(0);
    }
  });
  it.each(["en", "bn"] as const)("renders translated %s content and exact display prices", (locale) => {
    const worker = mockWorkerTiles[0];
    const html = renderToStaticMarkup(createElement(WorkerTile, { worker, locale, labels: labels[locale] }));
    expect(html).toContain(`lang="${locale}"`);
    expect(html).toContain(worker.name[locale]);
    expect(html).toContain(worker.city[locale]);
    expect(html).toContain(formatBDT(worker.priceMinor, locale));
    expect(html).toContain(labels[locale].demo);
    expect(html).toContain(labels[locale].noReviews);
    expect(html).toContain('href="/workers/demo-photographer-01"');
    expect(html).toContain("min-h-11");
    expect(html).not.toContain("<img");
  });
  it("supports a real aggregate and parent-appropriate heading without inventing one", () => {
    const worker = { ...mockWorkerTiles[0], rating: 4.5, reviewCount: 2, isDemo: false };
    const html = renderToStaticMarkup(createElement(WorkerTile, { worker, locale: "en", labels: labels.en, headingLevel: 2 }));
    expect(html).toContain("<h2");
    expect(html).toContain("4.5");
    expect(html).not.toContain(labels.en.demo);
    expect(html).not.toContain(labels.en.noReviews);
  });
  it("escapes display text and keeps slug characters inside the profile segment", () => {
    const worker = { ...mockWorkerTiles[0], name: { en: "<Demo>", bn: "নমুনা" }, slug: "demo/name?x=1" };
    const html = renderToStaticMarkup(createElement(WorkerTile, { worker, locale: "en", labels: labels.en }));
    expect(html).toContain("&lt;Demo&gt;");
    expect(html).toContain('href="/workers/demo%2Fname%3Fx%3D1"');
  });
});
