import { expect, test } from "@playwright/test";

test("visa explorer lists stay limits with sources", async ({ page }) => {
  await page.goto("/visas");
  await expect(
    page.getByRole("heading", { name: "Visa & stay limits" }),
  ).toBeVisible();
  await expect(page.getByText("Georgia", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("90 days").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Source/ }).first()).toBeVisible();
});

test("visa explorer filters by country name", async ({ page }) => {
  await page.goto("/visas");
  await page.getByPlaceholder("Search country").fill("georgia");
  await expect(page.getByText("Georgia", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("Thailand", { exact: false })).toHaveCount(0);
});

test("visa explorer links to tax residency pages", async ({ page }) => {
  await page.goto("/visas");
  await page.getByPlaceholder("Search country").fill("Portugal");
  await page.getByRole("link", { name: "Tax residency" }).first().click();
  await expect(page).toHaveURL(/\/residency\/pt/);
});

test("visa explorer applies passport overrides", async ({ page }) => {
  await page.goto("/visas");
  await page.getByRole("combobox", { name: "Passport" }).click();
  await page.getByRole("option", { name: "United States" }).click();
  await expect(page.getByText("Varies by passport").first()).toBeVisible();
  await page.getByPlaceholder("Search country").fill("Albania");
  await expect(page.getByText("365 days").first()).toBeVisible();
});

test("sitemap includes the visa explorer", async ({ page }) => {
  const response = await page.goto("/sitemap.xml");
  const body = await response?.text();
  expect(body).toContain("/visas");
});