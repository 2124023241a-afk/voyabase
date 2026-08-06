import { describe, expect, it } from "vitest";

import { buildIncomeInvoices, invoiceNumber } from "./invoice";
import type { Stay, Transaction } from "./types";

const stay: Stay = {
  id: "stay-1",
  city: "Chiang Mai",
  country: "Thailand",
  countryCode: "TH",
  startDate: "2026-07-20",
  endDate: "2026-08-20",
  visaType: "visa-free",
  visaDaysLeft: 90,
  budgetCurrency: "THB",
  budgetAmount: 40_000,
  notes: "",
};

const transactions: Transaction[] = [
  {
    id: "tx-1",
    stayId: stay.id,
    type: "income",
    amount: 1200,
    currency: "USD",
    category: "Freelance",
    date: "2026-08-03",
    note: "Client A",
  },
  {
    id: "tx-2",
    stayId: stay.id,
    type: "expense",
    amount: 500,
    currency: "THB",
    category: "Food",
    date: "2026-08-04",
    note: "",
  },
];

describe("invoice generation", () => {
  it("numbers invoices per month", () => {
    expect(invoiceNumber("2026-08", 0)).toBe("INV-2026-08-001");
    expect(invoiceNumber("2026-08", 11)).toBe("INV-2026-08-012");
  });

  it("builds invoices only from income transactions in the month", () => {
    const invoices = buildIncomeInvoices(transactions, [stay], "2026-08");
    expect(invoices).toHaveLength(1);
    expect(invoices[0].number).toBe("INV-2026-08-001");
    expect(invoices[0].stayCity).toBe("Chiang Mai");
    expect(invoices[0].description).toBe("Freelance");
    expect(invoices[0].amount).toBe(1200);
  });
});
