import { expect, test } from "@playwright/test";

test("workbench makes the Pro value concrete and unlocks it", async ({
  page,
}) => {
  await page.goto("/");

  const proValue = page
    .locator("section")
    .filter({ hasText: "Three questions Pro answers" });
  const feie = page
    .locator("section")
    .filter({ hasText: "330-day target" });
  const residency = page
    .locator("section")
    .filter({ hasText: "Tax residency slider" });

  await expect(proValue).toBeVisible();
  await expect(feie).toBeVisible();
  await expect(
    residency.getByText(
      "Pro projects the earliest date your planned stays could trigger a residency threshold.",
    ),
  ).toBeVisible();

  await proValue.getByRole("button", { name: "Upgrade to Pro" }).click();
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: "Upgrade to Pro" }),
  ).toBeVisible();
  await expect(
    page.getByRole("dialog").getByText("Demo upgrade"),
  ).toBeVisible();

  await page.getByRole("dialog").getByRole("button", { name: "Demo upgrade" }).click();

  await expect(proValue).not.toBeVisible();
  await expect(residency.getByText("Country breakdown")).toBeVisible();
  await expect(feie.getByText("Current 365 days")).toBeVisible();
});

test("pricing lists the new Pro outcomes", async ({ page }) => {
  await page.goto("/pricing");

  await expect(
    page.getByText("Actual vs planned day tracking"),
  ).toBeVisible();
  await expect(
    page.getByText("Projected residency trigger dates"),
  ).toBeVisible();
  await expect(
    page.getByText("FEIE 330-day qualification progress"),
  ).toBeVisible();
});
