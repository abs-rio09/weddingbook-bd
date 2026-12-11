import { describe, expect, it } from "vitest";
import { compareCatalogs, formatText } from "@/lib/i18n/catalog-tools";

describe("translation catalog parity", () => {
  it("allows translated order and repeated placeholders", () => {
    expect(compareCatalogs({ booking: { summary: "{name}: {count} ({name})" } },
      { booking: { summary: "{count} জন — {name}" } })).toEqual([]);
  });
  it("reports missing, extra and mismatched placeholders deterministically", () => {
    expect(compareCatalogs({ a: "Hello {name}", group: { b: "Continue" } }, { a: "হ্যালো {person}", extra: "নতুন" }))
      .toEqual([{ key: "a", kind: "placeholders" }, { key: "group.b", kind: "missing" }, { key: "extra", kind: "extra" }]);
  });
  it("checks nested keys regardless of insertion order", () => {
    expect(compareCatalogs({ a: "A", group: { b: "B" } }, { group: { b: "খ" }, a: "ক" })).toEqual([]);
  });
  it.each([null, [], {}, { title: "" }, { title: "  " }, { title: 2 }, { "group.title": "Title" }])("rejects malformed catalogs %j", (value) => {
    expect(() => compareCatalogs(value, { title: "শিরোনাম" })).toThrow(TypeError);
    expect(() => compareCatalogs({ title: "Title" }, value)).toThrow(TypeError);
  });
});

describe("plain-text interpolation", () => {
  it("keeps zero values and translated placeholder ordering", () => {
    expect(formatText("{count} জন, {name}", { count: 0, name: "নমুনা" })).toBe("0 জন, নমুনা");
    expect(formatText("{name} / {name}", { name: "Demo" })).toBe("Demo / Demo");
  });
  it("does not reinterpret replacement syntax or nested text", () => {
    expect(formatText("{text}", { text: "$& {next} <b>" })).toBe("$& {next} <b>");
  });
  it("supports exact large integer strings without numeric conversion", () => {
    expect(formatText("{value}", { value: BigInt("9007199254740993") })).toBe("9007199254740993");
  });
  it("rejects missing or inherited values", () => {
    expect(() => formatText("{name}", {})).toThrow(RangeError);
    expect(() => formatText("{toString}", {})).toThrow(RangeError);
  });
  it.each([NaN, Infinity, -Infinity])("rejects invalid number %s", (value) => {
    expect(() => formatText("{value}", { value })).toThrow(TypeError);
  });
});
