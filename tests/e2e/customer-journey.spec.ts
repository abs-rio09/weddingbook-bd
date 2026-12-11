import { expect, test } from "@playwright/test";

test("search → profile → mock booking → tracking", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your day. Your people.");
  await page.getByRole("link", { name: "Photography" }).click();
  await expect(page).toHaveURL(/\/workers\?category=photography$/);
  await expect(page.getByRole("heading", { name: "Workers found: 1" })).toBeVisible();

  await page.getByRole("link", { name: /View profile.*Ayaan Demo/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ayaan Demo");
  await page.getByRole("link", { name: /Start booking.*Basic package/ }).click();
  // Wait for the client step form to hydrate before interacting.
  await expect(page.getByRole("heading", { name: "Date and service" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  await page.getByLabel("Event date").selectOption("2027-01-15");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Your details" })).toBeFocused();
  await page.getByLabel("Full name").fill("Demo Guest");
  await page.getByLabel("Email").fill("guest@example.test");
  await page.getByLabel("Mobile number").fill("01712345678");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify" }).click();
  await page.getByRole("button", { name: /Pay advance/ }).click();
  await expect(page.getByRole("status")).toContainText("WB-DEMO-BD58");

  await page.getByRole("link", { name: "Track a booking" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Track a booking" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Booking reference").fill("WB-DEMO-BD58");
  await page.getByLabel("Email used for booking").fill("guest@example.test");
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page.getByRole("heading", { name: "WB-DEMO-BD58" })).toBeVisible();
});

test("filters keep state in the URL and show field errors", async ({ page }) => {
  await page.goto("/workers");
  await page.getByLabel("Minimum budget (BDT)").fill("20000");
  await page.getByLabel("Maximum budget (BDT)").fill("100");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/minPrice=20000/);
  await expect(page.getByLabel("Maximum budget (BDT)")).toHaveAccessibleDescription(/at least the minimum/);
});

test("language preference switches the document to Bangla", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Language").selectOption("bn");
  await expect(page.locator("html")).toHaveAttribute("lang", "bn");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("আপনার আয়োজন, আপনার পছন্দের মানুষ।");
  await page.context().clearCookies();
});

for (const path of ["/", "/workers", "/workers/ayaan-photography-1", "/checkout/bd58b09d-fddf-4614-8d5d-8a246011dc3d", "/booking/track"]) {
  test(`no horizontal overflow on ${path}`, async ({ page }) => {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("mobile menu opens, closes on Escape and returns focus", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile-360", "menu toggle is hidden on desktop");
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Menu" });
  await toggle.click();
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeHidden();
});
