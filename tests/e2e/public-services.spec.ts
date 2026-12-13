import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import bn from "../../messages/bn.json";
for (const locale of ["en", "bn"] as const) {
  test(`browse services and compare two offers (${locale})`, async ({ page, context, baseURL }) => {
    const t = locale === "bn" ? bn : en;
    await context.addCookies([{ name: "wb_locale", value: locale, url: baseURL! }]);
    await page.goto("/services");
    await expect(page.getByText(t.services.preview)).toBeVisible();
    await page.getByRole("main").getByRole("link", { name: t.services.compare }).click();
    await page.getByRole("checkbox").nth(0).check();
    await page.getByRole("checkbox").nth(1).check();
    await page.getByRole("button", { name: t.compare.submit }).click();
    await expect(page.getByRole("link", { name: t.compare.profile })).toHaveCount(2);
    await expect(page.getByRole("alert")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto("/compare?ids=bad&ids=also-bad");
    await expect(page.getByRole("alert")).toHaveText(t.compare.invalid);
  });
}
