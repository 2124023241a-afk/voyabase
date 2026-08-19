import { expect, test } from "@playwright/test";

test("city rankings page renders scores and filters", async ({ page }) => {
  await page.goto("/cities");
  await expect(
    page.getByRole("heading", { name: "City rankings", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("Chiang Mai").first()).toBeVisible();
  await expect(page.getByText("Lisbon").first()).toBeVisible();
  await expect(page.getByText("Score", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Cost", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Internet", { exact: true }).first()).toBeVisible();

  const budgetSelect = page.getByLabel("Max monthly budget");
  await budgetSelect.selectOption("1000");
  await expect(page.getByText("Bangkok").first()).toBeHidden();
  await expect(page.getByText("Chiang Mai").first()).toBeVisible();
  await expect(page.getByText("George Town").first()).toBeHidden();
});

test("city rankings cards can start a planned stay", async ({ page }) => {
  await page.goto("/cities");
  await page
    .getByRole("button", { name: "Plan a stay here" })
    .first()
    .click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("city rankings localizes", async ({ page }) => {
  await page.goto("/cities?lang=zh");
  await expect(
    page.getByRole("heading", { name: "城市评分榜", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("综合分").first()).toBeVisible();
  await expect(page.getByText("月预算上限").first()).toBeVisible();
});
