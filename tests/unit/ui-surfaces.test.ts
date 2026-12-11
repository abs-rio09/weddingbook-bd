import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";

const pagination = { page: 1, pageCount: 3, label: "পৃষ্ঠা নির্বাচন", previousLabel: "আগের", nextLabel: "পরের", currentLabel: "১ / ৩", onPageChange: () => {} };

describe("UI surfaces", () => {
  it("keeps card labeling and escapes content", () => {
    const html = renderToStaticMarkup(createElement(Card, { "aria-label": "Service" }, "<Demo>"));
    expect(html).toContain('aria-label="Service"');
    expect(html).toContain("bg-surface");
    expect(html).toContain("&lt;Demo&gt;");
  });
  it.each(["neutral", "success", "warning", "danger"] as const)("keeps a text label with %s tone", (tone) => {
    const html = renderToStaticMarkup(createElement(Badge, { tone }, "নমুনা"));
    expect(html).toContain("নমুনা");
    expect(html).toContain("border-current");
  });
  it("provides one loading status and decorative motion-safe bars", () => {
    const html = renderToStaticMarkup(createElement(Skeleton, { label: "লোড হচ্ছে", lines: 2 }));
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("লোড হচ্ছে");
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(2);
    expect(html).toContain("motion-reduce:animate-none");
  });
  it.each([0, -1, 9, 1.5, NaN])("rejects invalid skeleton size %s", (lines) => {
    expect(() => renderToStaticMarkup(createElement(Skeleton, { label: "Loading", lines }))).toThrow(RangeError);
  });
});

describe("pagination", () => {
  it("hides unnecessary pagination for a single page", () => {
    expect(renderToStaticMarkup(createElement(Pagination, { ...pagination, pageCount: 1 }))).toBe("");
  });
  it.each([1, 3])("disables only the boundary action on page %s", (page) => {
    const html = renderToStaticMarkup(createElement(Pagination, { ...pagination, page }));
    expect(html.match(/disabled=""/g)).toHaveLength(1);
    expect(html).toContain('aria-label="পৃষ্ঠা নির্বাচন"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("min-h-11");
  });
  it("keeps both actions available on a middle page", () => {
    expect(renderToStaticMarkup(createElement(Pagination, { ...pagination, page: 2 }))).not.toContain('disabled=""');
  });
  it.each([0, -1, 4, 1.5, NaN])("rejects invalid current page %s", (page) => {
    expect(() => renderToStaticMarkup(createElement(Pagination, { ...pagination, page }))).toThrow(RangeError);
  });
});
