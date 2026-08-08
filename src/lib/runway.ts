import { convertWithUsdRates, type UsdRateTable } from "./finance";
import type { CurrencyCode, Transaction } from "./types";

export interface RunwayInput {
  transactions: Transaction[];
  rates: UsdRateTable;
  defaultCurrency: CurrencyCode;
  savings?: number;
  today: string;
}

export interface RunwayResult {
  monthsWithData: number;
  monthlyExpense: number;
  monthlyIncome: number;
  netMonthly: number;
  runwayMonths: number | null;
  runwayDate: string | null;
}

export function addMonths(date: string, months: number): string {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  const wholeMonths = Math.floor(Math.max(0, months));
  const remainderDays = Math.round((months - wholeMonths) * 30);
  parsed.setUTCMonth(parsed.getUTCMonth() + wholeMonths);
  parsed.setUTCDate(parsed.getUTCDate() + remainderDays);
  return parsed.toISOString().slice(0, 10);
}

export function calculateRunway(input: RunwayInput): RunwayResult {
  const totalsByMonth = new Map<
    string,
    { expense: number; income: number }
  >();

  for (const transaction of input.transactions) {
    const month = transaction.date.slice(0, 7);
    if (!month) continue;
    const converted = convertWithUsdRates(
      transaction.amount,
      transaction.currency,
      input.defaultCurrency,
      input.rates,
    );
    const totals = totalsByMonth.get(month) ?? { expense: 0, income: 0 };
    if (transaction.type === "expense") {
      totals.expense += converted;
    } else {
      totals.income += converted;
    }
    totalsByMonth.set(month, totals);
  }

  const monthsWithData = totalsByMonth.size;
  const totalExpense = Array.from(totalsByMonth.values()).reduce(
    (sum, totals) => sum + totals.expense,
    0,
  );
  const totalIncome = Array.from(totalsByMonth.values()).reduce(
    (sum, totals) => sum + totals.income,
    0,
  );
  const divisor = Math.max(1, monthsWithData);
  const monthlyExpense = totalExpense / divisor;
  const monthlyIncome = totalIncome / divisor;
  const netMonthly = monthlyIncome - monthlyExpense;

  let runwayMonths: number | null = null;
  let runwayDate: string | null = null;
  if (input.savings != null && input.savings > 0 && monthlyExpense > 0) {
    runwayMonths = input.savings / monthlyExpense;
    runwayDate = addMonths(input.today, runwayMonths);
  }

  return {
    monthsWithData,
    monthlyExpense,
    monthlyIncome,
    netMonthly,
    runwayMonths,
    runwayDate,
  };
}
