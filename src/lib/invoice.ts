import { monthKey } from "./report";
import type { CurrencyCode, Stay, Transaction } from "./types";

export interface IncomeInvoice {
  number: string;
  date: string;
  stayCity: string;
  description: string;
  amount: number;
  currency: CurrencyCode;
}

export function invoiceNumber(yearMonth: string, index: number): string {
  return `INV-${yearMonth}-${String(index + 1).padStart(3, "0")}`;
}

export function buildIncomeInvoices(
  transactions: Transaction[],
  stays: Stay[],
  yearMonth: string,
): IncomeInvoice[] {
  const stayById = new Map(stays.map((stay) => [stay.id, stay]));
  return transactions
    .filter(
      (transaction) =>
        transaction.type === "income" &&
        monthKey(transaction.date) === yearMonth,
    )
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((transaction, index) => ({
      number: invoiceNumber(yearMonth, index),
      date: transaction.date,
      stayCity: stayById.get(transaction.stayId)?.city ?? "",
      description: transaction.category || transaction.note || "Income",
      amount: transaction.amount,
      currency: transaction.currency,
    }));
}
