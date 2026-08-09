import { expect, test } from "@playwright/test";

test("pricing and compare pages localize with the lang query", async ({
  page,
}) => {
  await page.goto("/pricing?lang=zh");
  await expect(
    page.getByRole("heading", {
      name: "一个让签证焦虑值回票价的工作台",
      level: 1,
    }),
  ).toBeVisible();
  await expect(page.getByText("团队版").first()).toBeVisible();
  await expect(page.getByText("推荐").first()).toBeVisible();

  await page.goto("/pricing?lang=ja");
  await expect(
    page.getByRole("heading", {
      name: "ビザの頭痛ひとつで元が取れるワークベンチ",
      level: 1,
    }),
  ).toBeVisible();

  await page.goto("/compare?lang=zh");
  await expect(
    page.getByRole("heading", { name: "城市对比", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("生活成本").first()).toBeVisible();
  await expect(page.getByText("网络质量").first()).toBeVisible();
});

test("partners page localizes with the lang query", async ({ page }) => {
  await page.goto("/partners?lang=zh");
  await expect(
    page.getByRole("heading", {
      name: "为长途旅行精选的服务生态",
      level: 1,
    }),
  ).toBeVisible();
  await expect(page.getByText("Wise", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("城市研究").first()).toBeVisible();
  await expect(page.getByText("打开工作台")).toBeVisible();

  await page.goto("/partners?lang=ja");
  await expect(
    page.getByRole("heading", {
      name: "長旅のためのパートナーエコシステム",
      level: 1,
    }),
  ).toBeVisible();
  await expect(page.getByText("パートナー", { exact: true }).first()).toBeVisible();
});

test("not-found page follows the saved language", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem(
      "nomad-os:state:v3",
      JSON.stringify({
        stays: [],
        transactions: [],
        settings: { language: "zh" },
      }),
    );
  });
  await page.goto("/definitely-missing-page");
  await expect(
    page.getByRole("heading", { name: "页面不存在", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("这个页面不存在或已经移动。")).toBeVisible();
  await expect(page.getByText("返回工作台")).toBeVisible();
});
