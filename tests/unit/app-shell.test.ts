import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getMessages, localeCookie, parseLocale } from "@/lib/i18n/locale";
import { HomeView } from "@/components/home/home-view";
import { mockServices, mockWorkersPage } from "@/lib/mocks/catalog";

describe("locale preference", () => {
  it.each([undefined, null, "fr", "BN", "bn; Path=/evil", {}, 1])("falls back for %j", (value) => {
    expect(parseLocale(value)).toBe("en");
  });
  it("accepts both locales and matching catalogs", () => {
    expect(parseLocale("bn")).toBe("bn");
    expect(parseLocale("en")).toBe("en");
    expect(Object.keys(getMessages("bn").shell)).toEqual(Object.keys(getMessages("en").shell));
  });
  it("serializes a bounded path-wide preference, secure on HTTPS", () => {
    expect(localeCookie("bn", true)).toBe("wb_locale=bn; Path=/; Max-Age=31536000; SameSite=Lax; Secure");
    expect(localeCookie("en", false)).not.toContain("Secure");
  });
});

describe("translated app shell", () => {
  it.each(["en", "bn"] as const)("renders %s labels and closed mobile controls", (locale) => {
    const text = getMessages(locale).shell;
    const html = renderToStaticMarkup(createElement(SiteHeader, { locale }));
    expect(html).toContain(`lang="${locale}"`);
    expect(html).toContain(`aria-label="${text.navigation}"`);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="primary-navigation"');
    expect(html).toContain('hidden w-full md:block');
    expect(html).toContain(text.language);
    expect(html).toMatch(new RegExp(`<option(?=[^>]*value="${locale}")(?=[^>]*selected)[^>]*>`));
    expect(html).not.toContain('/#workers');
    expect(html).not.toContain('/#track');
    const footer = renderToStaticMarkup(createElement(SiteFooter, { locale }));
    expect(footer).toContain(text.preview);
  });
  it("keeps a focusable skip target and real service anchor", () => {
    const html = renderToStaticMarkup(createElement(HomeView, { locale: "en", services: mockServices, workers: mockWorkersPage.items }));
    expect(html).toContain('id="main" tabindex="-1"');
    expect(html).toContain('id="services"');
  });
});
