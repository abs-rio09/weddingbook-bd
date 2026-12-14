import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { PreviewLoading } from "@/components/ui/preview-loading";
import { CompareView } from "@/components/compare-view";
import { compareCatalogs } from "@/lib/i18n/catalog-tools";
import { getMessages, type Locale } from "@/lib/i18n/locale";
import en from "../../messages/en.json";
import bn from "../../messages/bn.json";

describe("frontend preview states", () => {
  it("keeps EN/BN message key parity", () => {
    expect(compareCatalogs(en, bn)).toEqual([]);
  });

  for (const locale of ["en", "bn"] as Locale[]) {
    it("renders safe empty and error notices in " + locale, () => {
      const copy = getMessages(locale).states;
      const empty = renderToStaticMarkup(<EmptyState id="demo-empty" locale={locale}
        title={copy.empty} description={copy.emptyHint} />);
      const error = renderToStaticMarkup(<ErrorState locale={locale} />);
      expect(empty).toContain('aria-labelledby="demo-empty-title"');
      expect(empty).toContain(copy.empty);
      expect(empty).toContain(copy.emptyHint);
      expect(error).toContain('role="alert"');
      expect(error).toContain(copy.error);
    });

    it("keeps invalid comparison as an accessible error in " + locale, () => {
      const html = renderToStaticMarkup(<CompareView locale={locale} ids={["bad", "also-bad"]} />);
      expect(html).toContain('role="alert"');
      expect(html).toContain(getMessages(locale).compare.invalid);
    });
  }

  it("uses a cookie-independent, bilingual busy loading fallback", () => {
    const html = renderToStaticMarkup(<PreviewLoading />);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain(en.states.loading);
    expect(html).toContain(bn.states.loading);
  });
});
