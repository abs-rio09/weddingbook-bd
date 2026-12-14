import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import bn from "../../messages/bn.json";

for (const locale of ["en", "bn"] as const) {
  test("site navigation routes, locale and mobile disclosure (" + locale + ")", async ({ page, context, baseURL }, info) => {
    const t = locale === "bn" ? bn : en;
    await context.addCookies([{ name: "wb_locale", value: locale, url: baseURL! }]);
    await page.goto("/");
    const header = page.locator("header");
    const footer = page.locator("footer");
    const mobile = info.project.name === "mobile-360";
    const button = header.getByRole("button", { name: t.shell.menu });
    if (mobile) {
      await expect(header.getByRole("navigation", { name: t.shell.navigation })).toBeHidden();
      await button.click();
      await expect(button).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Escape");
      await expect(button).toBeFocused();
      await expect(button).toHaveAttribute("aria-expanded", "false");
      await button.click();
    }
    const destinations = [
      ["/services", t.shell.services],
      ["/compare", t.compare.title],
      ["/workers", t.shell.workers],
      ["/help", t.legal.pages.help.title],
      ["/terms", t.legal.pages.terms.title],
      ["/privacy", t.legal.pages.privacy.title],
      ["/cancellation-policy", t.legal.pages.cancellation.title],
      ["/login", t.account.titles.login],
      ["/worker/dashboard", t.workerDashboard.titles.dashboard],
      ["/admin", t.adminDashboard.titles.overview],
    ] as const;
    for (const [href, label] of destinations) {
      await expect(header.getByRole("link", { name: label, exact: true })).toHaveAttribute("href", href);
      await expect(footer.getByRole("link", { name: label, exact: true })).toHaveAttribute("href", href);
      const response = await page.request.get(new URL(href, baseURL!).toString());
      expect(response.ok(), href + " must exist").toBe(true);
    }
    await expect(header.getByRole("group", { name: t.workerDashboard.preview.split(":")[0] })).toBeVisible();
    await header.getByRole("link", { name: t.shell.services, exact: true }).click();
    await expect(page).toHaveURL(/\/services$/);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
