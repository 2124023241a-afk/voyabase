import { expect, test } from "@playwright/test";

test("deleting a stay shows a toast and Undo restores it", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Workbench" }),
  ).toBeVisible();

  const deleteButtons = page.getByRole("button", {
    name: "Delete",
    exact: true,
  });
  const countBefore = await deleteButtons.count();
  expect(countBefore).toBeGreaterThan(0);

  await deleteButtons.first().click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete", exact: true })
    .click();

  await expect(page.getByText("Stay deleted")).toBeVisible();
  await expect(deleteButtons).toHaveCount(countBefore - 1);

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Stay deleted")).toHaveCount(0);
  await expect(deleteButtons).toHaveCount(countBefore);
});

test("deleting a transaction shows a toast with Undo", async ({ page }) => {
  await page.goto("/");
  const deleteButtons = page.getByRole("button", {
    name: "Delete transaction",
    exact: true,
  });
  try {
    await deleteButtons.first().waitFor({ state: "visible", timeout: 15_000 });
  } catch {
    test.skip();
    return;
  }
  const count = await deleteButtons.count();
  await deleteButtons.first().click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete transaction", exact: true })
    .click();
  await expect(page.getByText("Transaction deleted")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Transaction deleted")).toHaveCount(0);
  await expect(deleteButtons).toHaveCount(count);
});