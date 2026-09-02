import { expect, test } from "@playwright/test";

const EMPTY_STATE = JSON.stringify({
  stays: [],
  transactions: [],
  settings: {
    defaultCurrency: "USD",
    displayTimezone: "Asia/Shanghai",
    language: "zh",
  },
});

test("first stay, transaction, Pro upgrade, CSV export and PDF report", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto("/");
  await page.evaluate((emptyState) => {
    localStorage.clear();
    localStorage.setItem("voyabase:state:v3", emptyState);
  }, EMPTY_STATE);
  await page.reload();

  await expect(page.getByText("停留工作台")).toBeVisible();
  await expect(page.getByText("快速开始")).toBeVisible();

  await page.getByRole("button", { name: "新建停留" }).first().click();
  await page.locator("#stay-city").fill("测试城市");
  await page.locator("#stay-country").fill("泰国");
  await page.locator("#stay-country-code").fill("TH");
  await page.locator("#stay-start").fill("2026-08-10");
  await page.locator("#stay-end").fill("2026-08-20");
  await page.locator("#stay-budget-amount").fill("3000");
  await page.getByRole("button", { name: "保存" }).click();
  await expect(page.getByText("测试城市").first()).toBeVisible();

  await page.goto("/finance");
  await expect(
    page.getByRole("heading", { name: "财务" }).first(),
  ).toBeVisible();
  await page
    .locator("section")
    .filter({ hasText: "交易流水" })
    .locator("button")
    .filter({ hasText: "记一笔" })
    .first()
    .click();
  await page.locator("#tx-amount").fill("800");
  await page.locator("#tx-category").fill("Freelance");
  await page.getByRole("button", { name: "保存" }).click();
  await expect(page.getByText("自由职业", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "升级 Pro" }).click();
  await page.getByRole("button", { name: "演示升级" }).click();
  await expect(page.getByRole("button", { name: "导出 CSV" })).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出 CSV" }).click();
  const download = await downloadPromise;
  const now = new Date();
  const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  expect(download.suggestedFilename()).toContain(`voyabase-${yearMonth}.csv`);

  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("button", { name: "PDF 报告" }).click();
  const popup = await popupPromise;
  await popup.waitForLoadState();
  expect(popup.url()).toContain(`/print/monthly?month=${yearMonth}`);
  await popup.close();

  await page.goto("/itinerary");
  await expect(page.getByText("行程时间线")).toBeVisible();
  await expect(page.getByText("测试城市, 泰国").first()).toBeVisible();
});
