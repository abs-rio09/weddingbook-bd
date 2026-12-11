import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EmptyState } from "@/components/ui/empty-state";

describe("EmptyState", () => {
  it("renders English copy with explicitly associated heading and description", () => {
    const html = renderToStaticMarkup(createElement(EmptyState, { id: "workers-empty" }));
    expect(html).toContain('lang="en"');
    expect(html).toContain('aria-labelledby="workers-empty-title"');
    expect(html).toContain('<h2 id="workers-empty-title"');
    expect(html).toContain('aria-describedby="workers-empty-description"');
    expect(html).toContain('id="workers-empty-description"');
    expect(html).toContain("No matching services.");
    expect(html).toContain("Try another date or filter.");
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("<button");
  });

  it("renders language-tagged Bangla copy", () => {
    const html = renderToStaticMarkup(createElement(EmptyState, { id: "bn-empty", locale: "bn" }));
    expect(html).toContain('lang="bn"');
    expect(html).toContain("মিলে যায় এমন সেবা পাওয়া যায়নি।");
    expect(html).toContain("অন্য তারিখ বা ফিল্টার চেষ্টা করুন।");
  });

  it("renders a caller-supplied action without inventing a route", () => {
    const action = createElement("a", { href: "#filters" }, "Change filters");
    const html = renderToStaticMarkup(createElement(EmptyState, { id: "search-empty", action }));
    expect(html).toContain('<a href="#filters">Change filters</a>');
  });

  it("escapes custom text and permits distinct identifiers", () => {
    const html = renderToStaticMarkup(createElement(EmptyState, {
      id: "custom-empty", title: "<script>unsafe</script>", description: "A & B",
    }));
    expect(html).toContain("&lt;script&gt;unsafe&lt;/script&gt;");
    expect(html).not.toContain("<script>");
    expect(html).toContain("A &amp; B");
    expect(html).toContain('id="custom-empty-title"');
    expect(html).not.toContain('id="workers-empty-title"');
  });
});
