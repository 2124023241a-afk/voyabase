import { expect, test } from "@playwright/test";

test("compliance calendar shows upcoming deadlines from stays", async ({
  page,
}) => {
  await page.goto("/calendar");
  await expect(
    page.getByRole("heading", { name: "Compliance calendar" }),
  ).toBeVisible();
  await expect(
    page.getByText(/Visa expires|Tax deadline|Residency threshold reached|No upcoming deadlines/).first(),
  ).toBeVisible();
});

test("compliance calendar offers an auto-updating subscription link", async ({
  page,
}) => {
  await page.goto("/calendar");
  await expect(page.getByText("Auto-updating calendar link")).toBeVisible();
  await expect(
    page.getByText("Sign in and enable sync to get a subscription link."),
  ).toBeVisible();
});

test("compliance calendar can export an ICS file", async ({ page }) => {
  await page.goto("/calendar");
  const button = page.getByRole("button", {
    name: "Download calendar (.ics)",
  });
  await expect(button).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await button.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(
    /^voyabase-compliance-\d{4}-\d{2}-\d{2}\.ics$/,
  );
  const path = await download.path();
  const fs = await import("node:fs/promises");
  const content = await fs.readFile(path, "utf8");
  expect(content).toContain("BEGIN:VCALENDAR");
  expect(content).toContain("BEGIN:VEVENT");
  expect(content).toContain("END:VCALENDAR");
  expect(content).toMatch(/SUMMARY:.+/);
});

test("data sources page lists rules and official sources", async ({
  page,
}) => {
  await page.goto("/data");
  await expect(
    page.getByRole("heading", { name: "Data sources & freshness" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Visa rules" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Tax rules" }),
  ).toBeVisible();
  await expect(page.getByText("Portugal", { exact: false }).first()).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Verification" }),
  ).toBeVisible();
  await expect(page.getByText("Recent rule updates")).toBeVisible();
});

test("sitemap includes calendar and data routes", async ({ page }) => {
  const response = await page.goto("/sitemap.xml");
  expect(response?.status()).toBe(200);
  const body = await response?.text();
  expect(body).toContain("/calendar");
  expect(body).toContain("/data");
});