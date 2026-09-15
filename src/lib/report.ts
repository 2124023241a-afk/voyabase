import { convertWithUsdRates, type UsdRateTable } from "./finance";
import type { CurrencyCode, Language, Stay, Transaction } from "./types";

export interface CategoryTotal {
  category: string;
  amount: number;
  count: number;
}

export interface MonthReport {
  yearMonth: string;
  income: number;
  expense: number;
  net: number;
  transactionCount: number;
  byCategory: CategoryTotal[];
}

export function monthKey(date: string): string {
  return date.slice(0, 7);
}

export function shiftMonth(yearMonth: string, delta: number): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(
    2,
    "0",
  )}`;
}

export function buildMonthReport(
  transactions: Transaction[],
  yearMonth: string,
  targetCurrency: CurrencyCode,
  rates: UsdRateTable,
): MonthReport {
  const inMonth = transactions.filter(
    (transaction) => monthKey(transaction.date) === yearMonth,
  );
  let income = 0;
  let expense = 0;
  const categories = new Map<string, { amount: number; count: number }>();

  for (const transaction of inMonth) {
    const converted = convertWithUsdRates(
      transaction.amount,
      transaction.currency,
      targetCurrency,
      rates,
    );
    if (transaction.type === "income") {
      income += converted;
    } else {
      expense += converted;
      const category = transaction.category.trim() || "Other";
      const current = categories.get(category) ?? { amount: 0, count: 0 };
      categories.set(category, {
        amount: current.amount + converted,
        count: current.count + 1,
      });
    }
  }

  const byCategory = Array.from(categories.entries())
    .map(([category, value]) => ({
      category,
      amount: Math.round(value.amount * 100) / 100,
      count: value.count,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    yearMonth,
    income: Math.round(income * 100) / 100,
    expense: Math.round(expense * 100) / 100,
    net: income - expense,
    transactionCount: inMonth.length,
    byCategory,
  };
}

function escapeCsv(value: string): string {
  const sanitized = /^[=+@-]/.test(value) ? `'${value}` : value;
  return `"${sanitized.replace(/"/g, '""')}"`;
}

export function transactionsToCsv(
  transactions: Transaction[],
  stays: Stay[],
  language: Language,
): string {
  const stayById = new Map(stays.map((stay) => [stay.id, stay]));
  const headers =
    language === "zh"
      ? ["日期", "类型", "金额", "币种", "分类", "停留", "备注"]
      : language === "ja"
        ? ["日付", "種類", "金額", "通貨", "カテゴリ", "滞在先", "メモ"]
        : ["Date", "Type", "Amount", "Currency", "Category", "Stay", "Note"];

  const rows = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((transaction) => [
      transaction.date,
      transaction.type === "income"
        ? language === "zh"
          ? "收入"
          : language === "ja"
            ? "収入"
            : "Income"
        : language === "zh"
          ? "支出"
          : language === "ja"
            ? "支出"
            : "Expense",
      transaction.amount.toFixed(2),
      transaction.currency,
      transaction.category ||
        (language === "ja"
          ? "その他"
          : language === "zh"
            ? "其他"
            : "Other"),
      stayById.get(transaction.stayId)?.city ?? "",
      transaction.note,
    ]);

  const lines = [
    headers.map(escapeCsv).join(","),
    ...rows.map((row) => row.map((cell) => escapeCsv(String(cell))).join(",")),
  ];
  return `\uFEFF${lines.join("\n")}`;
}
