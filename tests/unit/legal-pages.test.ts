import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LegalView, legalRoutes, type LegalPage } from "@/components/legal-view";
import { getMessages } from "@/lib/i18n/locale";

describe("demo policy and help pages", () => {
  it.each(["en", "bn"] as const)("renders four read-only %s pages with explicit demo labels", (locale) => {
    const t = getMessages(locale).legal;
    for (const page of Object.keys(legalRoutes) as LegalPage[]) {
      const html = renderToStaticMarkup(createElement(LegalView, { locale, page }));
      expect(html).toContain(t.preview);
      expect(html).toContain(t.demoNotice);
      expect(html).toContain(t.pages[page].scope);
      expect(html).toContain(t.pages[page].next);
      expect(html).toContain(`lang="${locale}"`);
      expect(html.match(/<h1\b/g)).toHaveLength(1);
      expect(html.match(/<h2\b/g)).toHaveLength(2);
      const currentLink = html.match(/<a\b[^>]*aria-current="page"[^>]*>/)?.[0];
      expect(currentLink).toContain(`href="${legalRoutes[page]}"`);
      expect(html).toContain('href="/booking/track"');
      expect(html).not.toContain("<form");
      expect(html).not.toContain("mailto:");
    }
  });
});
