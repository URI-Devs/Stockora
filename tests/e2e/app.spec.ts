import { test, expect } from "@playwright/test";

test("first-run PIN setup unlocks the dashboard", async ({ page }) => {
  await page.goto("/");

  await page.getByPlaceholder("• • • •").fill("1234");
  await page.getByPlaceholder("Confirm PIN").fill("1234");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByText("PIN saved. Enter it to unlock.")).toBeVisible();
  await page.getByPlaceholder("• • • •").fill("1234");
  await page.getByRole("button", { name: "Unlock" }).click();

  await expect(page.getByText("New Sale Bill")).toBeVisible();
  await expect(page.getByText("Today's Sales")).toBeVisible();
});

test("bottom navigation opens the stock screen", async ({ page }) => {
  await page.goto("/");
  await page.getByPlaceholder("• • • •").fill("1234");
  await page.getByPlaceholder("Confirm PIN").fill("1234");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByText("PIN saved. Enter it to unlock.")).toBeVisible();
  await page.getByPlaceholder("• • • •").fill("1234");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByText("New Sale Bill")).toBeVisible();

  await page.getByRole("button", { name: "📦 Stock", exact: true }).click();
  await expect(page.getByPlaceholder("Search item name…")).toBeVisible();
  await expect(page.getByRole("button", { name: "All", exact: true })).toBeVisible();
});
