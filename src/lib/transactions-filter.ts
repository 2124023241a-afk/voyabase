import type { Transaction, TransactionType } from "./types";

export interface TransactionFilters {
  query: string;
  stayId: string;
  type: "all" | TransactionType;
  month: string;
}

export const DEFAULT_TRANSACTION_FILTERS: TransactionFilters = {
  query: "",
  stayId: "all",
  type: "all",
  month: "all",
};

export function filterTransactions(
  transactions: Transaction[],
  filters: TransactionFilters,
): Transaction[] {
  const query = filters.query.trim().toLowerCase();
  return transactions.filter((transaction) => {
    if (filters.stayId !== "all" && transaction.stayId !== filters.stayId) {
      return false;
    }
    if (filters.type !== "all" && transaction.type !== filters.type) {
      return false;
    }
    if (
      filters.month !== "all" &&
      !transaction.date.startsWith(filters.month)
    ) {
      return false;
    }
    if (query) {
      const haystack = [
        transaction.description,
        transaction.category,
        transaction.note,
        transaction.currency,
        transaction.amount.toFixed(2),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function availableTransactionMonths(
  transactions: Transaction[],
): string[] {
  return Array.from(
    new Set(transactions.map((transaction) => transaction.date.slice(0, 7))),
  ).sort((a, b) => b.localeCompare(a));
}
