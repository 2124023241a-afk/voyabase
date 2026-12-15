import { expect, test } from "@playwright/test";

test("demo workspace can be reset and cleared from settings", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await page
    .locator("header")
    .getByRole("button", { name: "Settings" })
    .click();
  await page.getByRole("button", { name: "Reset demo workspace" }).click();
  await page.getByRole("button", { name: "Reset demo", exact: true }).click();

  const seeded = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("voyabase:state:v3") ?? "{}"),
  );
  expect(seeded.stays).toHaveLength(3);
  expect(seeded.stays.every((stay: { sample?: boolean }) => stay.sample)).toBe(
    true,
  );

  await page.getByRole("button", { name: "Clear sample data" }).click();
  await page.getByRole("button", { name: "Clear samples", exact: true }).click();

  const cleared = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("voyabase:state:v3") ?? "{}"),
  );
  expect(cleared.stays).toHaveLength(0);
  expect(cleared.transactions).toHaveLength(0);
  expect(cleared.deletedStayIds.length).toBeGreaterThanOrEqual(3);
});

test("settings stay reachable after the sample workspace is empty", async ({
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
  });
  await page.reload();

  await page
    .locator("header")
    .getByRole("button", { name: "Settings" })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
