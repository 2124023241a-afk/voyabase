import { expect, test } from "@playwright/test";

test("opens command menu with Ctrl+K and navigates to Finance", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Stays Workbench").first().waitFor({ state: "visible" });

  await page.keyboard.press("Control+k");
  await page
    .getByPlaceholder("Search stays, transactions and actions…")
    .waitFor({ state: "visible" });
  await expect(
    page.getByRole("button", { name: "Close search" }),
  ).toHaveCount(1);
  await page.keyboard.type("Finance");
  await page.getByRole("option", { name: "Finance", exact: true }).click();

  await page.waitForURL("**/finance");
  await expect(
    page.getByRole("heading", { name: "Finance", exact: true }),
  ).toBeVisible();
});
