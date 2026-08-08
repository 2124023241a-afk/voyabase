import { expect, test } from "@playwright/test";

test("runway tool calculates months and links to the workbench", async ({
  page,
}) => {
  await page.goto("/tools/runway");
  await expect(
    page.getByRole("heading", {
      name: "Financial runway calculator",
      level: 1,
    }),
  ).toBeVisible();
  await expect(page.getByText("Runway", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Depletion date")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Use my real transactions" }),
  ).toBeVisible();

  const expense = page.getByLabel("Monthly spending");
  await expense.fill("2000");
  await expect(page.getByText("2", { exact: true }).first()).toBeVisible();
});

test("runway tool localizes", async ({ page }) => {
  await page.goto("/tools/runway?lang=zh");
  await expect(
    page.getByRole("heading", { name: "财务续航计算器", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("当前储蓄")).toBeVisible();
  await expect(page.getByText("每月支出")).toBeVisible();
});
