import { expect, test } from "@playwright/test";

test("dashboard shows a localized city guide for the active stay", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page.getByText("City guide")).toBeVisible();
  await expect(page.getByText("Chiang Mai, Thailand").first()).toBeVisible();
  await expect(page.getByText("Where to stay")).toBeVisible();
  await expect(page.getByText("Work spaces")).toBeVisible();
  await expect(page.getByText("Cost", { exact: true })).toBeVisible();
  await expect(page.getByText("Internet", { exact: true })).toBeVisible();
  await expect(page.getByText("Best season")).toBeVisible();
});
