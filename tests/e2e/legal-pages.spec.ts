import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import bn from "../../messages/bn.json";
for (const locale of ["en", "bn"] as const) {
  test(`demo policy and help navigation (${locale})`, async ({ page, context, baseURL }) => {
    const t = (locale === "bn" ? bn : en).legal;
    await context.addCookies([{ name: "wb_locale", value: locale, url: baseURL! }]);
    for (const [route, key] of [["/terms", "terms"], ["/privacy", "privacy"], ["/cancellation-policy", "cancellation"], ["/help", "help"]] as const) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.pages[key].title);
      await expect(page.getByText(t.preview)).toBeVisible();
      await expect(page.getByText(t.demoNotice)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.getByRole("navigation", { name: t.navigation }).getByRole("link", { name: t.pages.privacy.title }).click();
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(page.getByRole("main")).toHaveAttribute("lang", locale);
  });
}
