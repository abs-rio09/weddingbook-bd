import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import bn from "../../messages/bn.json";
for (const locale of ["en", "bn"] as const) {
  test(`account preview never signs in or redirects (${locale})`, async ({ page, context, baseURL }) => {
    const t = (locale === "bn" ? bn : en).account;
    await context.addCookies([{ name: "wb_locale", value: locale, url: baseURL! }]);
    const apiCalls: string[] = [];
    page.on("request", (request) => { if (request.url().includes("/api/")) apiCalls.push(request.url()); });
    for (const [route, key] of [["/login", "login"], ["/register", "register"], ["/forgot-password", "forgot"], ["/dashboard/bookings", "bookings"], ["/dashboard/profile", "profile"]] as const) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.titles[key]);
      await expect(page.getByText(t.preview)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.goto("/login?next=https%3A%2F%2Fexample.invalid");
    await page.getByRole("button", { name: t.submit.login }).click();
    await expect(page.getByLabel(t.fields.email)).toBeFocused();
    await page.getByLabel(t.fields.email).fill("demo@example.invalid");
    await page.getByLabel(t.fields.password).fill("demo-only-value");
    await page.getByRole("button", { name: t.submit.login }).click();
    await expect(page.getByRole("main").getByRole("status")).toHaveText(t.inactive);
    await expect(page.getByLabel(t.fields.password)).toHaveValue("");
    await expect(page).toHaveURL(/\/login\?next=/);
    expect(apiCalls).toEqual([]);
  });
}
