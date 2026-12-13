import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import bn from "../../messages/bn.json";
for (const locale of ["en", "bn"] as const) {
  test(`admin preview routes and safe actions (${locale})`, async ({ page, context, baseURL }) => {
    const t = (locale === "bn" ? bn : en).adminDashboard;
    await context.addCookies([{ name: "wb_locale", value: locale, url: baseURL! }]);
    for (const route of ["", "/workers", "/catalog", "/bookings", "/reviews", "/audit", "/payments"]) {
      await page.goto(`/admin${route}`);
      await expect(page.getByText(t.preview)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    const trigger = page.getByRole("button", { name: `${t.actions.recheck}: DEMO-C1` });
    await trigger.focus(); await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toContainText(t.unavailable);
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await expect(page.getByRole("dialog")).not.toBeVisible();
  });
}
