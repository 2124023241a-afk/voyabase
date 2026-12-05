import { expect, test } from "@playwright/test";

function dateFromToday(days: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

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
  await page.evaluate(
    ({ startDate, endDate }) => {
      localStorage.clear();
      localStorage.setItem(
        "voyabase:state:v3",
        JSON.stringify({
          stays: [
            {
              id: "prior-schengen",
              city: "Madrid",
              country: "Spain",
              countryCode: "ES",
              startDate,
              endDate,
              visaType: "visa-free",
              visaDaysLeft: 30,
              budgetCurrency: "EUR",
              budgetAmount: 0,
              notes: "",
            },
          ],
          transactions: [],
          settings: {
            defaultCurrency: "USD",
            displayTimezone: "UTC",
            language: "en",
            region: "global",
          },
        }),
      );
    },
    { startDate: dateFromToday(-60), endDate: dateFromToday(-1) },
  );
  await page.reload();
  const start = page.getByLabel("Start date");
  const end = page.getByLabel("End date");
  await start.fill(dateFromToday(30));
  await end.fill(dateFromToday(110));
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
