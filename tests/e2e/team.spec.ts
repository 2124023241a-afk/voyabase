import { expect, test } from "@playwright/test";

test("team workspace shows members, billing and compliance context", async ({
  page,
}) => {
  await page.goto("/team");

  await expect(
    page.getByRole("heading", { name: "Remote compliance workspace" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Personal" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Team" })).toBeVisible();
  await expect(page.getByText("Aiko Tanaka").first()).toBeVisible();
  await expect(page.getByText("Marcus Silva").first()).toBeVisible();
  await expect(page.getByText("Nora Chen").first()).toBeVisible();
  await expect(page.getByText("$57", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Team tax calendar")).toBeVisible();

  await page.getByRole("button", { name: "Invite member" }).click();
  await page.locator("#member-name").fill("Jane Doe");
  await page.locator("#member-email").fill("jane@example.com");
  await page
    .locator('[role="dialog"]')
    .getByRole("button", { name: "Save", exact: true })
    .click();
  await expect(page.getByText("Jane Doe").first()).toBeVisible();
});

test("availability links render outside working hours", async ({ page }) => {
  await page.goto("/availability/aiko-tanaka");

  await expect(
    page.getByRole("heading", { name: "Aiko Tanaka" }),
  ).toBeVisible();
  await expect(page.getByText("Asia/Tokyo").first()).toBeVisible();
  await expect(page.getByText("09:00 - 18:00")).toBeVisible();
});

test("invite page degrades gracefully when accounts are not configured", async ({
  page,
}) => {
  await page.goto("/invite/demo-token");
  await expect(page.getByText("Sign in before accepting this invite.")).toBeVisible();
});
