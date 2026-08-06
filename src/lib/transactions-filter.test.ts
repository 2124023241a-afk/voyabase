import { describe, expect, it } from "vitest";

import {
  availableTransactionMonths,
  filterTransactions,
  type TransactionFilters,
} from "./transactions-filter";
import type { Transaction } from "./types";

const base: Transaction = {
  id: "tx-1",
  stayId: "stay-1",
  type: "expense",
  amount: 850,
  currency: "USD",
  category: "Accommodation",
  date: "2026-08-01",
  note: "",
  description: "Airbnb Bangkok",
  source: "csv",
};

const transactions: Transaction[] = [
  base,
  {
    ...base,
    id: "tx-2",
    type: "income",
    amount: 1200,
    category: "Freelance",
    date: "2026-08-03",
    description: "Upwork payment",
  },
  {
    ...base,
    id: "tx-3",
    stayId: "stay-2",
    amount: 12,
    category: "Transport",
    date: "2026-07-10",
    description: "Uber ride",
  },
];

const all: TransactionFilters = {
  query: "",
  stayId: "all",
  type: "all",
  month: "all",
};

describe("transaction filters", () => {
  it("returns everything with default filters", () => {
    expect(filterTransactions(transactions, all)).toHaveLength(3);
  });

  it("filters by stay, type, month and query", () => {
    expect(
      filterTransactions(transactions, { ...all, stayId: "stay-1" }),
    ).toHaveLength(2);
    expect(
      filterTransactions(transactions, { ...all, type: "income" }),
    ).toHaveLength(1);
    expect(
      filterTransactions(transactions, { ...all, month: "2026-08" }),
    ).toHaveLength(2);
    expect(
      filterTransactions(transactions, { ...all, query: "uber" }),
    ).toHaveLength(1);
  });

  it("lists months newest first", () => {
    expect(availableTransactionMonths(transactions)).toEqual([
      "2026-08",
      "2026-07",
    ]);
  });
});
