import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import bn from "../../messages/bn.json";
for (const locale of ["en", "bn"] as const) {
  test(`result ignores forged gateway parameters (${locale})`, async ({ page, context, baseURL }) => {
    const t = (locale === "bn" ? bn : en).result;
    await context.addCookies([{ name: "wb_locale", value: locale, url: baseURL! }]);
    await page.goto("/booking/result?status=validated&allocationStatus=allocated&success=true&amount=600000");
    await expect(page.getByText(t.preview)).toBeVisible();
    await expect(page.getByRole("heading", { name: t.states.pending })).toBeVisible();
    await expect(page.getByRole("heading", { name: t.states.allocated })).toHaveCount(0);
    await page.getByRole("button", { name: t.actions.check_status }).click();
    await expect(page.getByRole("status")).toHaveText(t.unavailable);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
