import { expect, test } from "@playwright/test";

test("home search opens the filtered worker list", async ({ page }) => {
  await page.goto("/");
  await page.locator("#hero-category").selectOption("photography");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/\/workers\?category=photography&city=/);
  await expect(page.locator("main:visible").getByRole("heading", { level: 1 })).toBeVisible();
});

test("hero animation can be paused", async ({ page }) => {
  await page.goto("/");
  const flower = page.locator(".shapla-flower");
  const state = () => flower.evaluate((node) => getComputedStyle(node).animationPlayState);
  await page.getByRole("button", { name: "Pause animation" }).click();
  await expect.poll(state).toBe("paused");
  await page.getByRole("button", { name: "Play animation" }).click();
  await expect.poll(state).toBe("running");
});

test("reduced motion leaves a still, complete page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Pause animation" })).toBeHidden();
  await expect(page.locator(".shapla")).toBeVisible();
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
});
