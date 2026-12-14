// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { siteNavigation } from "@/components/site-navigation";
import { getMessages, type Locale } from "@/lib/i18n/locale";

afterEach(cleanup);

describe.each(["en", "bn"] as Locale[])("bilingual discovery links (%s)", (locale) => {
  it("links to live routes from header and footer without duplicates", () => {
    const expected = siteNavigation(locale);
    render(<><SiteHeader locale={locale} /><SiteFooter locale={locale} /></>);
    const header = within(screen.getByRole("banner"));
    const footer = within(screen.getByRole("contentinfo"));
    for (const { href, label } of [...expected.primary, ...expected.policies, ...expected.previews]) {
      expect(header.getByRole("link", { name: label, exact: true })).toHaveAttribute("href", href);
      expect(footer.getByRole("link", { name: label, exact: true })).toHaveAttribute("href", href);
    }
    expect(header.getByRole("group", { name: expected.previewLabel })).toBeInTheDocument();
    expect(footer.getByRole("group", { name: expected.previewLabel })).toBeInTheDocument();
  });

  it("keeps mobile disclosure, Escape focus return, and link dismissal", async () => {
    const user = userEvent.setup();
    render(<SiteHeader locale={locale} />);
    const header = within(screen.getByRole("banner"));
    const t = getMessages(locale).shell;
    const button = header.getByRole("button", { name: t.menu });
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute("aria-expanded", "false");
    await user.click(button);
    await user.click(header.getByRole("link", { name: t.services, exact: true }));
    expect(button).toHaveAttribute("aria-expanded", "false");
  });
});
