import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LandingHero } from "@/components/landing-hero";
import { getMessages } from "@/lib/i18n/locale";

describe("LandingHero", () => {
  it.each(["en", "bn"] as const)("renders the %s catalog headline with one language tag", (locale) => {
    const text = getMessages(locale).home;
    const html = renderToStaticMarkup(createElement(LandingHero, { locale }));
    expect(html).toMatch(new RegExp(`<section lang="${locale}" aria-labelledby="hero-title"`));
    expect(html).toContain(`>${text.title}</h1>`);
    expect(html).toContain(text.tagline);
    expect(html).toContain(text.cta);
  });

  it("keeps the approved default copy and a keyboard-native anchor", () => {
    const html = renderToStaticMarkup(createElement(LandingHero));
    expect(html).toContain("Your day. Your people.");
    expect(html).toContain('href="#services"');
    expect(html).toContain("min-h-11");
    expect(html).not.toContain("/checkout");
    expect(html).not.toContain("/register");
  });
});
