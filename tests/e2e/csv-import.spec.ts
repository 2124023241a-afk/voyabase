import { expect, test } from "@playwright/test";

const BANK_CSV = `Date,Description,Amount,Currency,Type,Category
2026-08-01,Airbnb Bangkok,-850.00,USD,expense,
2026-08-02,Uber ride,-12.00,USD,expense,
`;

test("imports a bank CSV with auto categorization", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem(
      "voyabase:state:v3",
      JSON.stringify({
        stays: [
          {
            id: "stay-1",
            city: "Bangkok",
            country: "Thailand",
            countryCode: "TH",
            startDate: "2026-08-01",
            endDate: "2026-08-31",
            visaType: "visa-free",
            visaDaysLeft: 30,
            budgetCurrency: "USD",
            budgetAmount: 3000,
            notes: "",
          },
        ],
        transactions: [],
        settings: {
          defaultCurrency: "USD",
          displayTimezone: "America/New_York",
          language: "en",
          region: "us",
        },
      }),
    );
  });
  await page.reload();

  await page.goto("/finance");
  await page.getByRole("button", { name: "Import CSV" }).click();
  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: "bank.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(BANK_CSV),
    });
  await expect(page.getByText("Ready to import: 2")).toBeVisible();
  await page.getByRole("button", { name: "Import (2)" }).click();

  await expect(
    page.getByText(/Airbnb Bangkok · Accommodation/),
  ).toBeVisible();
  await expect(
    page.getByText(/Uber ride · Transport/),
  ).toBeVisible();
  const importedCount = await page.evaluate(() => {
    const raw = localStorage.getItem("voyabase:state:v3");
    return raw ? (JSON.parse(raw) as { transactions: unknown[] }).transactions.length : 0;
  });
  expect(importedCount).toBe(2);

  const airbnbRow = page.locator("li").filter({ hasText: "Airbnb Bangkok" });
  await airbnbRow.getByRole("button", { name: "Edit" }).click();
  await page.locator("#tx-amount").fill("950");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    page.locator("section").filter({ hasText: "Transactions" }).getByText(/950\.00/),
  ).toBeVisible();

  const transactionsSection = page
    .locator("section")
    .filter({ hasText: "Transactions" });
  await page.locator("#transaction-search").fill("Airbnb");
  await expect(
    transactionsSection.getByText(/Airbnb Bangkok/),
  ).toBeVisible();
  await expect(
    transactionsSection.getByText(/Uber ride/),
  ).toHaveCount(0);
});
