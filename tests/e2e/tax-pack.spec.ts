import { expect, test } from "@playwright/test";

test("tax pack page summarizes the year and exports audit data", async ({
  page,
}) => {
  await page.goto("/print/tax-pack?year=2026");
  await expect(page.getByText(/Annual tax pack/)).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Days by country" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Data integrity" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Transaction ledger" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Stay evidence index" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Rule versions & sources" }),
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
  expect(content).toContain("Transaction ledger");
  expect(content).toContain("Rules and sources");

  const jsonDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download audit data (JSON)" }).click();
  const jsonDownload = await jsonDownloadPromise;
  expect(jsonDownload.suggestedFilename()).toBe(
    "voyabase-tax-pack-2026.json",
  );
  const json = JSON.parse(
    await fs.readFile(await jsonDownload.path(), "utf8"),
  ) as {
    year: number;
    ledger: unknown[];
    evidence: unknown[];
    checks: unknown[];
  };
  expect(json.year).toBe(2026);
  expect(json.ledger.length).toBeGreaterThan(0);
  expect(json.evidence.length).toBeGreaterThan(0);
  expect(Array.isArray(json.checks)).toBe(true);
});

test("compliance calendar links to the tax pack", async ({ page }) => {
  await page.goto("/calendar");
  await page.getByRole("link", { name: "Open tax pack" }).click();
  await expect(page).toHaveURL(/\/print\/tax-pack\?year=/);
  await expect(page.getByText(/Annual tax pack/)).toBeVisible();
});
