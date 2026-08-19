import { expect, test } from "@playwright/test";

test("residency country page renders facts, radar preview and Pro CTA", async ({
  page,
}) => {
  await page.goto("/residency/pt");
  await expect(
    page.getByRole("heading", { name: /Portugal/ }),
  ).toBeVisible();
  await expect(page.getByText("Country facts")).toBeVisible();
  await expect(page.getByText("Rolling 365 days")).toBeVisible();

  await page.getByLabel("Country").first();
  await expect(page.getByLabel("Country")).toHaveValue("PT");

  await expect(page.getByText("Your residency timeline")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save to workbench" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Unlock with Pro" }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Unlock with Pro" })
    .click();
  await expect(page).toHaveURL(/\/pricing/);
});

test("tax residency tool shows the radar preview and country index", async ({
  page,
}) => {
  await page.goto("/tools/tax-residency");
  await expect(page.getByText("Your residency timeline")).toBeVisible();
  await expect(page.getByText("Residency calculators by country")).toBeVisible();
  await page.getByRole("link", { name: /Portugal/ }).click();
  await expect(page).toHaveURL(/\/residency\/pt/);
  await expect(
    page.getByRole("heading", { name: /Portugal/ }),
  ).toBeVisible();
});

test("sitemap lists residency country routes", async ({ page }) => {
  const response = await page.goto("/sitemap.xml");
  expect(response?.status()).toBe(200);
  const body = await response?.text();
  expect(body).toContain("/residency");
  expect(body).toContain("/residency/pt");
  expect(body).toContain("/residency/th");
  expect(body).toContain("/residency/jp");
});