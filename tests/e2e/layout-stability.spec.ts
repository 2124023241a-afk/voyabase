import { expect, test } from "@playwright/test";

async function mainMetrics(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const main = document.querySelector("main");
    const rect = main?.getBoundingClientRect();
    return {
      x: rect ? Math.round(rect.x) : null,
      width: rect ? Math.round(rect.width) : null,
      clientWidth: document.documentElement.clientWidth,
    };
  });
}

async function dialogMetrics(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    const rect = dialog?.getBoundingClientRect();
    return {
      x: rect ? Math.round(rect.x) : null,
      y: rect ? Math.round(rect.y) : null,
      width: rect ? Math.round(rect.width) : null,
      height: rect ? Math.round(rect.height) : null,
      bodyOverflow: getComputedStyle(document.body).overflow,
      bodyMarginRight: getComputedStyle(document.body).marginRight,
    };
  });
}

test("buttons and dialogs keep the layout stable", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Stays Workbench").first().waitFor({ state: "visible" });
  const baseline = await mainMetrics(page);

  await page
    .locator("header")
    .getByRole("button", { name: "日本語", exact: true })
    .click();
  await page.getByText("滞在ワークベンチ").waitFor({ state: "visible" });
  expect(await mainMetrics(page)).toEqual(baseline);

  await page
    .locator("header")
    .getByRole("button", { name: "中文", exact: true })
    .click();
  await page.getByText("停留工作台").waitFor({ state: "visible" });
  await page
    .locator("header")
    .getByRole("button", { name: "EN", exact: true })
    .click();
  await page.getByText("Stays Workbench").waitFor({ state: "visible" });

  await page
    .locator("header")
    .getByRole("button", { name: "New stay", exact: true })
    .click();
  await page.locator('[role="dialog"]').waitFor({ state: "visible" });
  expect(await mainMetrics(page)).toEqual(baseline);
  const dialogBaseline = await dialogMetrics(page);

  await page.locator("#stay-visa-type").click();
  await page.locator('[role="listbox"]').waitFor({ state: "visible" });
  expect(await dialogMetrics(page)).toEqual(dialogBaseline);
  await page.getByRole("option", { name: "Digital nomad" }).click();
  await page.waitForTimeout(200);
  expect(await dialogMetrics(page)).toEqual(dialogBaseline);

  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.waitForTimeout(200);
  expect(await dialogMetrics(page)).toEqual(dialogBaseline);

  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.locator('[role="dialog"]').waitFor({ state: "hidden" });

  await page
    .locator("header")
    .getByRole("button", { name: "Settings", exact: true })
    .click();
  await page.locator('[role="dialog"]').waitFor({ state: "visible" });
  expect(await mainMetrics(page)).toEqual(baseline);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.locator('[role="dialog"]').waitFor({ state: "hidden" });

  await page.getByRole("button", { name: "Copy reminder" }).click();
  await page.getByText("Copied").waitFor({ state: "visible" });
  expect(await mainMetrics(page)).toEqual(baseline);
});
