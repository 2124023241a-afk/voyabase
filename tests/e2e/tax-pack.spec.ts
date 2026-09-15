import { expect, test } from "@playwright/test";

test("tax pack page summarizes the year and exports CSV", async ({ page }) => {
  await page.goto("/print/tax-pack?year=2026");
  await expect(page.getByText(/Annual tax pack/)).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Days by country" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Visa history" }),
  ).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download data (CSV)" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("voyabase-tax-pack-2026.csv");
  const fs = await import("node:fs/promises");
  const content = await fs.readFile(await download.path(), "utf8");
  expect(content).toContain("Days by country");
  expect(content).toContain("Visa history");
  expect(content).toContain("Finance summary");
});

test("compliance calendar links to the tax pack", async ({ page }) => {
  await page.goto("/calendar");
  await page.getByRole("link", { name: "Open tax pack" }).click();
  await expect(page).toHaveURL(/\/print\/tax-pack\?year=/);
  await expect(page.getByText(/Annual tax pack/)).toBeVisible();
});