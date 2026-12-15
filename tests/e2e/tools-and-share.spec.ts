import { expect, test } from "@playwright/test";

function dateFromToday(days: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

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

test("shared calculator links restore every planned stay", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: "http://localhost:3012",
  });
  await page.goto("/tools/schengen");
  await page.waitForLoadState("networkidle");

  await page.getByLabel("1 · Start date").fill(dateFromToday(-40));
  await page.getByLabel("1 · End date").fill(dateFromToday(-31));
  await expect(page.getByText("10", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Add a stay" }).click();
  await page.getByLabel("2 · Start date").fill(dateFromToday(-20));
  await page.getByLabel("2 · End date").fill(dateFromToday(-1));

  await page.getByRole("button", { name: "Copy share link" }).click();
  await expect(
    page.getByRole("button", { name: "Link copied" }),
  ).toBeVisible();
  const shareUrl = await page.evaluate(() => navigator.clipboard.readText());
  expect(shareUrl).toContain("/tools/schengen?");

  await page.goto(shareUrl);
  await expect(page.getByLabel("1 · Start date")).toHaveValue(
    dateFromToday(-40),
  );
  await expect(page.getByLabel("1 · End date")).toHaveValue(dateFromToday(-31));
  await expect(page.getByLabel("2 · Start date")).toHaveValue(
    dateFromToday(-20),
  );
  await expect(page.getByLabel("2 · End date")).toHaveValue(
    dateFromToday(-1),
  );
  await expect(page.getByText("30", { exact: true }).first()).toBeVisible();
});

test("multi-stay tool plans import into the workbench one stay at a time", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem(
      "voyabase:state:v3",
      JSON.stringify({
        stays: [],
        transactions: [],
        settings: {
          defaultCurrency: "USD",
          displayTimezone: "UTC",
          language: "en",
          region: "global",
        },
      }),
    );
    localStorage.setItem("voyabase:plan:v1", "pro");
  });

  await page.goto("/tools/schengen");
  await expect
    .poll(async () => {
      await page.getByLabel("1 · Start date").fill("2026-04-01");
      await page.getByLabel("1 · End date").fill("2026-04-10");
      return {
        start: await page.getByLabel("1 · Start date").inputValue(),
        end: await page.getByLabel("1 · End date").inputValue(),
      };
    })
    .toEqual({ start: "2026-04-01", end: "2026-04-10" });
  await page.getByRole("button", { name: "Add a stay" }).click();
  await page.getByLabel("2 · Start date").fill("2026-05-01");
  await page.getByLabel("2 · End date").fill("2026-05-20");
  await page.getByRole("button", { name: "Save to workbench" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("dialog").getByLabel("Start date"),
  ).toHaveValue("2026-04-01");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("dialog").getByLabel("Start date"),
  ).toHaveValue("2026-05-01");
  await expect(
    page.getByRole("dialog").getByLabel("End date"),
  ).toHaveValue("2026-05-20");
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
