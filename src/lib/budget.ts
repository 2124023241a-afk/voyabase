import { convertWithUsdRates, type UsdRateTable } from "./finance";
import type { Stay, Transaction } from "./types";

export interface BudgetSummary {
  spent: number;
  income: number;
  net: number;
  ratio: number;
}

export function calculateBudgetSummary(
  stay: Stay,
  transactions: Transaction[],
  rates: UsdRateTable,
): BudgetSummary {
  let spent = 0;
  let income = 0;

  for (const transaction of transactions) {
    if (transaction.stayId !== stay.id) continue;
    const converted = convertWithUsdRates(
      transaction.amount,
      transaction.currency,
      stay.budgetCurrency,
      rates,
    );
    if (transaction.type === "expense") {
      spent += converted;
    } else {
      income += converted;
    }
  }

  const ratio = stay.budgetAmount > 0 ? spent / stay.budgetAmount : 0;
  const roundedSpent = Math.round(spent * 100) / 100;
  const roundedIncome = Math.round(income * 100) / 100;
  return {
    spent: roundedSpent,
    income: roundedIncome,
    net: Math.round((roundedIncome - roundedSpent) * 100) / 100,
    ratio,
  };
}
