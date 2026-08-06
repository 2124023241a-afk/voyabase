import { describe, expect, it } from "vitest";

import {
  categorizeDescription,
  filterNewImports,
  parseCsvRows,
  parseTransactionsCsv,
  transactionImportKey,
} from "./csv-import";
import type { Transaction } from "./types";

const WISE_CSV = `Date,Description,Amount,Currency,Type,Category
2026-08-01,Airbnb Bangkok,-850.00,USD,expense,
02/08/2026,Coffee at cafe,-4.50,EUR,expense,
2026-08-03,Upwork payment,1200.00,USD,income,Freelance
`;

describe("CSV parser", () => {
  it("splits quoted rows with commas", () => {
    const rows = parseCsvRows('a,"b, c",d\ne,f,g\n');
    expect(rows).toEqual([
      ["a", "b, c", "d"],
      ["e", "f", "g"],
    ]);
  });

  it("parses a Wise-style CSV into typed transactions", () => {
    const result = parseTransactionsCsv(WISE_CSV);
    expect(result.errors).toEqual([]);
    expect(result.transactions).toHaveLength(3);
    expect(result.transactions[0]).toMatchObject({
      date: "2026-08-01",
      amount: 850,
      currency: "USD",
      type: "expense",
      category: "Accommodation",
    });
    expect(result.transactions[1]).toMatchObject({
      date: "2026-08-02",
      currency: "EUR",
      type: "expense",
      category: "Food",
    });
    expect(result.transactions[2]).toMatchObject({
      category: "Freelance",
      type: "income",
    });
  });

  it("reports rows with invalid dates or amounts", () => {
    const result = parseTransactionsCsv(
      `Date,Amount,Currency\nnot-a-date,10,USD\n2026-08-01,abc,USD\n`,
    );
    expect(result.transactions).toHaveLength(0);
    expect(result.errors).toHaveLength(2);
  });
});

describe("auto categorization and dedupe", () => {
  it("categorizes by keywords", () => {
    expect(categorizeDescription("Airbnb Bangkok", "expense")).toBe(
      "Accommodation",
    );
    expect(categorizeDescription("Uber ride", "expense")).toBe("Transport");
    expect(categorizeDescription("Upwork payout", "income")).toBe("Income");
    expect(categorizeDescription("mystery charge", "expense")).toBe("Other");
  });

  it("skips duplicate rows already imported", () => {
    const rows = parseTransactionsCsv(WISE_CSV).transactions;
    const existing: Transaction[] = [
      {
        id: "existing",
        stayId: "stay-1",
        type: "expense",
        amount: 850,
        currency: "USD",
        category: "Accommodation",
        date: "2026-08-01",
        note: "",
        source: "csv",
        importKey: transactionImportKey(rows[0]),
      },
    ];
    const fresh = filterNewImports(rows, existing);
    expect(fresh).toHaveLength(2);
    expect(fresh[0].description).toBe("Coffee at cafe");
  });
});
