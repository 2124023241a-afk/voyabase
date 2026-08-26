import { expect, test } from "@playwright/test";

test("compliance calendar shows upcoming deadlines from stays", async ({
  page,
}) => {
  await page.goto("/calendar");
  await expect(
    page.getByRole("heading", { name: "Compliance calendar" }),
  ).toBeVisible();
  await expect(page.getByText("Next 30 days")).toBeVisible();
  await expect(page.getByText("Visa expires").first()).toBeVisible();
  await expect(page.getByText("days").first()).toBeVisible();
});

test("data sources page lists rules and official sources", async ({
  page,
}) => {
  await page.goto("/data");
  await expect(
    page.getByRole("heading", { name: "Data sources & freshness" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Visa rules" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Tax rules" }),
  ).toBeVisible();
  await expect(page.getByText("Portugal", { exact: false }).first()).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Verification" }),
  ).toBeVisible();
  await expect(page.getByText("Recent rule updates")).toBeVisible();
});

test("sitemap includes calendar and data routes", async ({ page }) => {
  const response = await page.goto("/sitemap.xml");
  expect(response?.status()).toBe(200);
  const body = await response?.text();
  expect(body).toContain("/calendar");
  expect(body).toContain("/data");
});