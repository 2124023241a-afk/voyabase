import { expect, test } from "@playwright/test";

test("trip planner checks a draft trip against all limits", async ({
  page,
}) => {
  await page.goto("/planner");
  await expect(
    page.getByRole("heading", { name: "Trip planner & visa check" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Check this trip" }).click();

  await expect(page.getByText("Schengen 90/180").first()).toBeVisible();
  await expect(page.getByText("Visa allowance").first()).toBeVisible();
  await expect(page.getByText("Tax residency").first()).toBeVisible();
  await expect(page.getByText(/days/).first()).toBeVisible();
});

test("planner flags a Schengen breach for a long Europe trip", async ({
  page,
}) => {
  await page.goto("/planner");
  const start = page.getByLabel("Start date");
  const end = page.getByLabel("End date");
  await start.fill("2026-10-01");
  await end.fill("2026-12-20");
  await page.getByRole("button", { name: "Check this trip" }).click();
  await expect(
    page.getByText("First breach day").first(),
  ).toBeVisible();
});

test("compliance calendar links to the planner", async ({ page }) => {
  await page.goto("/calendar");
  await page.getByRole("link", { name: "Plan a trip" }).click();
  await expect(page).toHaveURL(/\/planner/);
  await expect(
    page.getByRole("heading", { name: "Trip planner & visa check" }),
  ).toBeVisible();
});