import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import bn from "../../messages/bn.json";

for (const locale of ["en", "bn"] as const) {
  test(`worker preview routes and local calendar (${locale})`, async ({ page, context, baseURL }) => {
    const t = (locale === "bn" ? bn : en).workerDashboard;
    await context.addCookies([{ name: "wb_locale", value: locale, url: baseURL! }]);
    const requests: string[] = [];
    page.on("request", (request) => { if (request.url().includes("/api/")) requests.push(request.url()); });
    for (const route of ["dashboard", "jobs", "jobs/demo-01", "profile", "calendar"]) {
      await page.goto(`/worker/${route}`);
      await expect(page.getByText(t.preview)).toBeVisible();
      await expect(page.getByRole("main")).toHaveAttribute("lang", locale);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
    await page.getByRole("button", { name: t.actions.block_date, exact: true }).click();
    await expect(page.getByRole("status")).toHaveText(t.localChange);
    await page.getByRole("button", { name: t.actions.unblock_date, exact: true }).click();
    await expect(page.getByRole("button", { name: t.actions.block_date, exact: true })).toBeEnabled();
    await page.goto("/worker/profile");
    await page.getByLabel(t.name).fill("Demo Editor");
    await page.getByRole("button", { name: t.submit }).click();
    await expect(page.getByRole("status")).toHaveText(t.noSave);
    expect(requests).toEqual([]);
  });
}
