import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import bn from "../../messages/bn.json";
for (const locale of ["en", "bn"] as const) {
  test(`browse services and compare two offers (${locale})`, async ({ page, context, baseURL }) => {
    const t = locale === "bn" ? bn : en;
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await context.addCookies([{ name: "wb_locale", value: locale, url: baseURL! }]);
    await page.goto("/services");
    await expect(page.getByText(t.services.preview)).toBeVisible();
    await page.getByRole("main").getByRole("link", { name: t.services.compare }).click();
    await page.getByRole("checkbox").nth(0).check();
    await page.getByRole("checkbox").nth(1).check();
    await page.getByRole("button", { name: t.compare.submit }).click();
    const content = page.getByRole("main");
    await expect(content.getByRole("link", { name: t.compare.profile })).toHaveCount(2);
    // Check form errors, not the framework's document-level route announcer.
    await expect(content.getByRole("alert")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto("/compare?ids=bad&ids=also-bad");
    await expect(content.getByRole("alert")).toHaveText(t.compare.invalid);
    expect(pageErrors).toEqual([]);
  });
}
