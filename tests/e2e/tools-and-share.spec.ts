import { expect, test } from "@playwright/test";

test("public tools pages render calculators and link to the workbench", async ({
  page,
}) => {
  await page.goto("/tools");
  await expect(
    page.getByRole("heading", { name: "Digital nomad tools" }),
  ).toBeVisible();
  await expect(page.getByText("183-day tax residency calculator")).toBeVisible();
  await expect(page.getByText("Schengen 90/180 calculator")).toBeVisible();

  await page.goto("/tools/tax-residency");
  await expect(
    page.getByRole("heading", {
      name: "183-day tax residency calculator",
      level: 1,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Result", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Days used")).toBeVisible();
  await expect(page.getByText("Days remaining")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save to workbench" }),
  ).toBeVisible();

  await page.goto("/tools/schengen");
  await expect(
    page.getByRole("heading", {
      name: "Schengen 90/180 calculator",
      level: 1,
    }),
  ).toBeVisible();
  await expect(page.getByText("30", { exact: true }).first()).toBeVisible();
});

test("calculator save actions prefill a planned stay in the workbench", async ({
  page,
}) => {
  await page.goto("/tools/schengen");
  await page.getByRole("button", { name: "Save to workbench" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("dialog").getByLabel("City"),
  ).toHaveValue("Schengen Area");

  await page.goto("/tools/feie");
  await page.getByRole("button", { name: "Save to workbench" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("dialog").getByLabel("City"),
  ).toHaveValue("Outside US");
});

test("share year report shows the empty state and app header links to tools", async ({
  page,
}) => {
  await page.goto("/share/year");
  await expect(
    page.getByRole("heading", { name: "My travel year in review" }),
  ).toBeVisible();
  await expect(page.getByText("No travel data to show yet.")).toBeVisible();

  await page.goto("/");
  await page.setViewportSize({ width: 1536, height: 900 });
  await page
    .locator("header")
    .getByRole("link", { name: "Tools", exact: true })
    .click();
  await expect(page.getByText("Digital nomad tools")).toBeVisible();
});

test("share year report can download a share image", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem(
      "voyabase:state:v3",
      JSON.stringify({
        stays: [
          {
            id: "s1",
            city: "Chiang Mai",
            country: "Thailand",
            countryCode: "TH",
            startDate: "2026-01-01",
            endDate: "2026-02-01",
            visaType: "visa-free",
            visaDaysLeft: 60,
            budgetCurrency: "THB",
            budgetAmount: 40000,
            notes: "",
          },
        ],
        transactions: [],
        settings: { language: "en" },
      }),
    );
  });
  await page.goto("/share/year");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download image" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain("voyabase-");
  expect(download.suggestedFilename()).toContain(".png");
});

test("traveler profile shows a name and empty state", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem(
      "voyabase:state:v3",
      JSON.stringify({
        stays: [],
        transactions: [],
        settings: { language: "en" },
      }),
    );
  });
  await page.goto("/traveler");
  await expect(page.getByText("No travel data to show yet.")).toBeVisible();
  await page.getByLabel("Your name").fill("Sam");
  await expect(page.getByText("Sam", { exact: true })).toBeVisible();
});
