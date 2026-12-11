import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Modal } from "@/components/ui/modal";
import { Toast } from "@/components/ui/toast";

const modal = { id: "confirmation", open: false, title: "তথ্য যাচাই", closeLabel: "বন্ধ করুন", onDismiss: () => {}, children: "<Demo>" };

describe("native modal", () => {
  it("renders a labeled closed dialog with a native close control", () => {
    const html = renderToStaticMarkup(createElement(Modal, modal));
    expect(html).toContain("<dialog");
    expect(html).toContain('aria-labelledby="confirmation-title"');
    expect(html).toContain('id="confirmation-title"');
    expect(html).toContain('type="button"');
    expect(html).toContain("বন্ধ করুন");
    expect(html).toContain("min-h-11");
    expect(html).toContain("&lt;Demo&gt;");
    expect(html).not.toContain(' open=""');
    expect(html).not.toContain("aria-describedby");
  });
  it("associates optional description with its element", () => {
    const html = renderToStaticMarkup(createElement(Modal, { ...modal, description: "নমুনা তথ্য" }));
    expect(html).toContain('aria-describedby="confirmation-description"');
    expect(html).toContain('id="confirmation-description"');
    expect(html).toContain("নমুনা তথ্য");
  });
});

describe("persistent feedback", () => {
  it.each(["info", "success"] as const)("announces %s politely without a mandatory action", (tone) => {
    const html = renderToStaticMarkup(createElement(Toast, { tone, message: "পরিবর্তন সংরক্ষিত" }));
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-atomic="true"');
    expect(html).not.toContain("<button");
  });
  it("uses alert for errors and keeps a translated dismiss action", () => {
    const html = renderToStaticMarkup(createElement(Toast, { tone: "error", message: "<Error>", onDismiss: () => {}, dismissLabel: "বন্ধ করুন" }));
    expect(html).toContain('role="alert"');
    expect(html).toContain("&lt;Error&gt;");
    expect(html).toContain("বন্ধ করুন");
    expect(html).toContain('type="button"');
  });
});
