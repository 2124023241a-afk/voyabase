import { expect, test } from "@playwright/test";

test("city comparison page shows snapshot cards and tools page links to it", async ({
  page,
}) => {
  await page.goto("/compare");
  await expect(
    page.getByRole("heading", { name: "City comparison", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("Chiang Mai").first()).toBeVisible();
  await expect(page.getByText("Lisbon").first()).toBeVisible();
  await expect(page.getByText("Mexico City").first()).toBeVisible();
  await expect(page.getByText("Cost", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Internet", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Best season").first()).toBeVisible();

  await page.goto("/tools");
  await page.getByRole("link", { name: /City comparison/ }).click();
  await expect(
    page.getByRole("heading", { name: "City comparison", level: 1 }),
  ).toBeVisible({ timeout: 20_000 });
});
