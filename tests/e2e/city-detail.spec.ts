import { expect, test } from "@playwright/test";

test("city detail page renders guide, score and visa info", async ({
  page,
}) => {
  await page.goto("/cities/chiang-mai");
  await expect(
    page.getByRole("heading", { name: "Chiang Mai", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("City guide").first()).toBeVisible();
  await expect(page.getByText("Visa info")).toBeVisible();
  await expect(page.getByText("Nomad score")).toBeVisible();
  await expect(page.getByText("Similar cities").first()).toBeVisible();
  await expect(page.getByText("Stable").first()).toBeVisible();
});

test("city detail localizes and rankings link to it", async ({ page }) => {
  await page.goto("/cities/mexico-city?lang=zh");
  await expect(
    page.getByRole("heading", { name: "墨西哥城", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("签证信息").first()).toBeVisible();
  await expect(page.getByText("同类城市推荐").first()).toBeVisible();
  await expect(page.getByText("正在升温").first()).toBeVisible();

  await page.goto("/cities");
  await page.getByRole("link", { name: "Chiang Mai", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Chiang Mai", level: 1 }),
  ).toBeVisible({ timeout: 20_000 });
});

test("city detail can start a planned stay in the workbench", async ({
  page,
}) => {
  await page.goto("/cities/chiang-mai");
  await page.getByRole("button", { name: "Plan a stay here" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("dialog").getByLabel("City"),
  ).toHaveValue("Chiang Mai");
});

test("sitemap lists static and city routes", async ({ page }) => {
  const response = await page.goto("/sitemap.xml");
  expect(response?.status()).toBe(200);
  const body = await response?.text();
  expect(body).toContain("/pricing");
  expect(body).toContain("/privacy");
  expect(body).toContain("/terms");
  expect(body).toContain("/tools/runway");
  expect(body).toContain("/tools/feie");
  expect(body).toContain("/cities/chiang-mai");
  expect(body).toContain("/cities/medellin");
  expect(body).toContain("/cities/budapest");
  expect(body).toContain("/cities/berlin");
  expect(body).toContain("/cities/ho-chi-minh-city");
});
