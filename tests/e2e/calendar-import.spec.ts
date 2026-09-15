import { expect, test } from "@playwright/test";

const ICS = [
  "BEGIN:VCALENDAR",
  "VERSION:2.0",
  "BEGIN:VEVENT",
  "UID:trip-1",
  "SUMMARY:Lisbon workation",
  "LOCATION:Lisbon",
  "DTSTART;VALUE=DATE:20261001",
  "DTEND;VALUE=DATE:20261011",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

test("imports stays from an .ics calendar export", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Import from calendar" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();

  await page.locator('input[type="file"]').setInputFiles({
    name: "trips.ics",
    mimeType: "text/calendar",
    buffer: Buffer.from(ICS),
  });

  await expect(page.getByText("Trips found: 1")).toBeVisible();
  await expect(page.getByText("Lisbon · PT")).toBeVisible();

  await page.getByRole("button", { name: "Import stays (1)" }).click();
  await expect(page.getByText("Stays imported: 1").first()).toBeVisible();

  await expect(
    page.getByText("Lisbon", { exact: false }).first(),
  ).toBeVisible();
});
