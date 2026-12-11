import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";

describe("shared form controls", () => {
  it("does not submit by default and retains translated button names", () => {
    const html = renderToStaticMarkup(createElement(Button, null, "এগিয়ে যান"));
    expect(html).toContain('type="button"');
    expect(html).toContain("এগিয়ে যান");
    expect(html).toContain("min-h-11");
    expect(renderToStaticMarkup(createElement(Button, { type: "submit" }, "Continue"))).toContain('type="submit"');
  });
  it.each(["primary", "secondary", "danger"] as const)("supports %s and a disabled loading state", (variant) => {
    const html = renderToStaticMarkup(createElement(Button, { variant, loading: true }, "Continue"));
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('disabled=""');
  });
  it("links visible labels, helper and error text while retaining caller descriptions", () => {
    const html = renderToStaticMarkup(createElement(Input, {
      id: "email", label: "ইমেইল", type: "email", required: true,
      hint: "Contact only", error: "Invalid email", "aria-describedby": "privacy",
    }));
    expect(html).toContain('for="email"');
    expect(html).toContain('aria-describedby="privacy email-hint email-error"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('role="alert"');
    expect(html).toContain('required=""');
  });
  it("does not invent errors or descriptions and escapes user-supplied text", () => {
    const html = renderToStaticMarkup(createElement(Input, { id: "name", label: "<Name>", defaultValue: "<script>" }));
    expect(html).not.toContain("aria-invalid");
    expect(html).not.toContain("aria-describedby");
    expect(html).toContain("&lt;Name&gt;");
    expect(html).not.toContain("<script>");
  });
  it("preserves native select behavior and translated labels", () => {
    const html = renderToStaticMarkup(createElement(Select, { id: "city", label: "শহর", defaultValue: "dhaka", disabled: true },
      createElement("option", { value: "dhaka" }, "ঢাকা")));
    expect(html).toContain('for="city"');
    expect(html).toContain('disabled=""');
    expect(html).toContain('selected=""');
    expect(html).toContain("ঢাকা");
  });
  it("passes ISO date bounds to the native input without claiming availability", () => {
    const html = renderToStaticMarkup(createElement(DatePicker, { id: "date", label: "তারিখ", min: "2027-01-01", max: "2027-03-31" }));
    expect(html).toContain('type="date"');
    expect(html).toContain('min="2027-01-01"');
    expect(html).toContain('max="2027-03-31"');
  });
});
