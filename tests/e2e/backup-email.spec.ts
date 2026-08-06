import { expect, test } from "@playwright/test";

test("exports a backup and gracefully handles unconfigured email", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem(
      "nomad-os:state:v3",
      JSON.stringify({
        stays: [],
        transactions: [],
        settings: {
          defaultCurrency: "USD",
          displayTimezone: "UTC",
          language: "en",
          region: "us",
        },
      }),
    );
  });
  await page.reload();
  await expect(page.getByText("Stays Workbench")).toBeVisible();

  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(
    page.getByText("Data backup", { exact: true }),
  ).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(
    /^nomad-os-backup-\d{4}-\d{2}-\d{2}\.json$/,
  );

  await page.locator("#settings-reminder-email").fill("test@example.com");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator("#reminder-email")).toHaveValue(
    "test@example.com",
  );
  await page.getByRole("button", { name: "Send email reminder" }).click();
  await expect(page.getByText("Email service not configured")).toBeVisible();
});
