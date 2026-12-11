import { describe, expect, it } from "vitest";
import { formatBDT, type MoneyLocale } from "@/lib/format/bdt";

describe("formatBDT", () => {
  it.each([
    ["0", "BDT\u00a00.00"],
    ["1", "BDT\u00a00.01"],
    ["99", "BDT\u00a00.99"],
    ["100", "BDT\u00a01.00"],
    ["5000000", "BDT\u00a050,000.00"],
    ["9007199254740993", "BDT\u00a090,071,992,547,409.93"],
    ["9223372036854775807", "BDT\u00a092,233,720,368,547,758.07"],
  ])("formats %s poisha exactly", (input, expected) => {
    expect(formatBDT(input)).toBe(expected);
  });

  it.each([
    ["0", "৳\u00a0০.০০"],
    ["1", "৳\u00a0০.০১"],
    ["5000000", "৳\u00a0৫০,০০০.০০"],
    ["123456789", "৳\u00a0১২,৩৪,৫৬৭.৮৯"],
  ])("uses Bengali digits and grouping for %s", (input, expected) => {
    expect(formatBDT(input, "bn")).toBe(expected);
  });

  it.each(["", "01", "-1", "+1", "1.0", "1e3", " 1", "1 ", "1\n", "1\r", "১", "99999999999999999999"])(
    "rejects noncanonical input %j", (input) => {
      expect(() => formatBDT(input)).toThrow(TypeError);
    },
  );

  it("rejects bigint overflow", () => {
    expect(() => formatBDT("9223372036854775808")).toThrow(RangeError);
  });

  it("rejects runtime values outside the typed API", () => {
    // Simulate unvalidated JSON crossing a typed boundary.
    expect(() => formatBDT(100 as unknown as string)).toThrow(TypeError);
    expect(() => formatBDT(null as unknown as string)).toThrow(TypeError);
    expect(() => formatBDT("1", "fr" as MoneyLocale)).toThrow(RangeError);
  });
});
