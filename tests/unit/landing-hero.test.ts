import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LandingHero } from "@/components/landing-hero";
import Home from "@/app/page";

describe("LandingHero", () => {
  it("renders the approved English and Bangla headline with language tags", () => {
    const html = renderToStaticMarkup(createElement(LandingHero));
    expect(html).toContain('aria-labelledby="hero-title"');
    expect(html).toMatch(/<h1[^>]*id="hero-title"[^>]*lang="en"/);
    expect(html).toContain("Your day. Your people.");
    expect(html).toContain("আপনার আয়োজন, আপনার পছন্দের মানুষ।");
    expect(html).toMatch(/<p lang="bn"/);
  });

  it("offers a keyboard-native anchor instead of an unavailable booking action", () => {
    const html = renderToStaticMarkup(createElement(LandingHero));
    expect(html).toContain('href="#services"');
    expect(html).toContain("min-h-11");
    expect(html).toContain("Explore services");
    expect(html).toContain("সেবা খুঁজুন");
    expect(html).not.toContain("/checkout");
    expect(html).not.toContain("/register");
  });

  it("integrates with one page heading, a real target and the honest availability notice", () => {
    const html = renderToStaticMarkup(createElement(Home));
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain('id="services"');
    expect(html).toContain("Worker search, profiles and booking are being built");
    expect(html).toContain("available yet.");
  });
});
