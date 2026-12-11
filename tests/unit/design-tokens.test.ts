import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio, parseHex } from "@/lib/design/contrast";
import { colorTokens, contrastPairs } from "@/lib/design/tokens";

describe("contrastRatio", () => {
  it("matches WCAG extremes", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
  });

  it("is symmetric", () => {
    expect(contrastRatio("#70283D", "#F8F4ED")).toBeCloseTo(
      contrastRatio("#F8F4ED", "#70283D"),
      10,
    );
  });

  it("rejects malformed hex", () => {
    expect(() => parseHex("#FFF")).toThrow();
    expect(() => parseHex("70283D")).toThrow();
  });
});

describe("design system tokens", () => {
  it.each(contrastPairs)("$fg on $bg meets $min:1", ({ fg, bg, min }) => {
    expect(contrastRatio(colorTokens[fg], colorTokens[bg])).toBeGreaterThanOrEqual(min);
  });

  it("matches the documented ratios in DESIGN_SYSTEM.md", () => {
    // e.g. "| text / ivory | 14.26:1 |" rows
    const doc = readFileSync("docs/ui/DESIGN_SYSTEM.md", "utf8");
    const rows = [...doc.matchAll(/^\| (\w+) \/ (\w+) \| ([\d.]+):1 \|/gm)];
    expect(rows.length).toBe(contrastPairs.length);
    for (const [, fg, bg, ratio] of rows) {
      const actual = contrastRatio(
        colorTokens[fg as keyof typeof colorTokens],
        colorTokens[bg as keyof typeof colorTokens],
      );
      expect(actual).toBeCloseTo(Number(ratio), 1);
    }
  });

  it("keeps globals.css in sync with tokens.ts", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    for (const [name, hex] of Object.entries(colorTokens)) {
      const cssName = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
      expect(css).toContain(`--color-${cssName}: ${hex};`);
    }
  });
});
