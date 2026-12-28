import { expect, test } from "@playwright/test";

const routes = [
  "/", "/services", "/compare", "/workers", "/workers/ayaan-photography-1",
  "/checkout/bd58b09d-fddf-4614-8d5d-8a246011dc3d",
  "/booking/track", "/booking/result",
  "/terms", "/privacy", "/cancellation-policy", "/help",
  "/login", "/register", "/forgot-password", "/dashboard/bookings", "/dashboard/profile",
  "/worker/dashboard", "/worker/jobs", "/worker/jobs/demo-01", "/worker/calendar", "/worker/profile",
  "/admin", "/admin/workers", "/admin/catalog", "/admin/bookings",
  "/admin/payments", "/admin/reviews", "/admin/audit",
] as const;

const untranslatedKey = /(?:^|[\s([{"'])(?:shell|homeV2|home|catalog|workers|profile|booking|tracking|workerDashboard|adminDashboard|result|services|compare|legal|account)\.[A-Za-z][A-Za-z0-9_.]*/;

for (const locale of ["en", "bn"] as const) {
  test("full-route accessibility regression (" + locale + ")", async ({ page, context, baseURL }, info) => {
    await context.addCookies([{ name: "wb_locale", value: locale, url: baseURL! }]);
    for (const route of routes) {
      await test.step(route, async () => {
        const response = await page.goto(route);
        expect.soft(response?.status(), route + " HTTP response").toBe(200);
        await expect.soft(page.locator("html"), route + " language").toHaveAttribute("lang", locale);
        await expect.soft(page.locator("main"), route + " main region").toHaveCount(1);
        await expect.soft(page.locator("h1"), route + " single page heading").toHaveCount(1);
        await expect.soft(page.locator("table th:not([scope])"), route + " table headers need scope").toHaveCount(0);

        const controls = page.locator("input:not([type=hidden]):visible, select:visible, textarea:visible, button:visible");
        for (const control of await controls.all()) {
          await expect.soft(control, route + " accessible control name").toHaveAccessibleName(/\S/);
        }
        const text = await page.locator("body").innerText();
        expect.soft(text, route + " untranslated message key").not.toMatch(untranslatedKey);
        if (info.project.name === "mobile-360") {
          const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
          expect.soft(fits, route + " must fit a 360px viewport").toBe(true);
        }

        const cta = page.locator("main a[href]:visible, main button:not([disabled]):visible, main input[type=submit]:visible").first();
        if ((await cta.count()) === 0) {
          expect.soft(false, route + " needs a keyboard-reachable main CTA").toBe(true);
          return;
        }
        await cta.focus();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
        await expect.soft(cta, route + " CTA reached with Tab").toBeFocused();
        const focus = await cta.evaluate((element) => {
          const style = getComputedStyle(element);
          return { width: parseFloat(style.outlineWidth), kind: style.outlineStyle };
        });
        expect.soft(focus.kind, route + " visible focus style").not.toBe("none");
        expect.soft(focus.width, route + " visible focus ring width").toBeGreaterThanOrEqual(2);
      });
    }
  });
}
