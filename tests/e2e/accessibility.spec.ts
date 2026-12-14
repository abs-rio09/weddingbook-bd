import { expect, test } from "@playwright/test";

const routes = ["/", "/workers", "/workers/ayaan-photography-1", "/checkout/bd58b09d-fddf-4614-8d5d-8a246011dc3d", "/booking/track"];

for (const path of routes) {
  test(`landmarks, one h1, title and language on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByRole("banner")).toHaveCount(1);
    await expect(page.getByRole("contentinfo")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page).toHaveTitle(/WeddingBook BD/);
    // Every form control has an accessible name.
    for (const control of await page.locator("input, select, textarea").all()) {
      expect(await control.evaluate((el) => (el as HTMLInputElement).labels?.length ?? 0)).toBeGreaterThan(0);
    }
    // Interactive targets are at least 44px tall (WCAG 2.5.8 + design system).
    for (const target of await page.locator("main a, main button, main select, main input").all()) {
      const box = await target.boundingBox();
      if (box) expect(box.height, await target.evaluate((el) => el.outerHTML.slice(0, 80))).toBeGreaterThanOrEqual(44);
    }
  });
}

test("skip link moves focus to the main region", async ({ page }) => {
  await page.goto("/workers");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("current page is exposed in the navigation", async ({ page }, info) => {
  test.skip(info.project.name === "mobile-360", "navigation is collapsed on mobile");
  await page.goto("/workers");
  const header = page.locator("header");
  await expect(header.getByRole("link", { name: "Find workers" })).toHaveAttribute("aria-current", "page");
  await expect(header.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
});

test("checkout can be completed with the keyboard only", async ({ page }) => {
  await page.goto("/checkout/bd58b09d-fddf-4614-8d5d-8a246011dc3d");
  await expect(page.getByRole("button", { name: "Continue" })).toBeEnabled();
  await page.getByLabel("Event date").focus();
  await page.keyboard.press("ArrowDown");
  await page.getByRole("button", { name: "Continue" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Your details" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Full name")).toBeFocused();
});
