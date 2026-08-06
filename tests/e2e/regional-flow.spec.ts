import { expect, test } from "@playwright/test";

function stateWith(region: string, language: string) {
  return JSON.stringify({
    stays: [],
    transactions: [],
    settings: {
      defaultCurrency: region === "jp" ? "JPY" : "USD",
      displayTimezone: region === "jp" ? "Asia/Tokyo" : "America/New_York",
      language,
      region,
    },
  });
}

test("US region shows tax reminders and finance partners", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(
    (state) => {
      localStorage.clear();
      localStorage.setItem("nomad-os:state:v3", state);
    },
    stateWith("us", "en"),
  );
  await page.reload();

  await expect(page.getByText("Stays Workbench")).toBeVisible();
  await expect(page.getByText("Tax reminders")).toBeVisible();
  await expect(page.getByText("Quarterly estimated tax").first()).toBeVisible();

  await page.goto("/finance");
  await expect(page.getByText("Partners")).toBeVisible();
  const wise = page.getByRole("link", { name: /Wise/ });
  await expect(wise).toBeVisible();
  await expect(wise).toHaveAttribute("href", /wise\.com/);
});

test("Japan region switches UI to Japanese and shows filing window", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(
    (state) => {
      localStorage.clear();
      localStorage.setItem("nomad-os:state:v3", state);
    },
    stateWith("jp", "ja"),
  );
  await page.reload();

  await expect(page.getByText("滞在ワークベンチ")).toBeVisible();
  await expect(page.getByText("税務リマインダー")).toBeVisible();
  await expect(page.getByText("申告期間").first()).toBeVisible();
});
