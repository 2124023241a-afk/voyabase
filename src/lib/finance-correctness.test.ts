import { describe, expect, it } from "vitest";

import { FALLBACK_USD_RATES, convertWithUsdRates } from "./finance";
import { buildIncomeInvoices, invoiceNumber } from "./invoice";
import { teamAvailability } from "./team";
import type { Stay, TeamMember, Transaction } from "./types";

describe("currency conversion correctness", () => {
  it("rounds converted amounts to cents", () => {
    const result = convertWithUsdRates(1, "USD", "THB", FALLBACK_USD_RATES);
    expect(result).toBeCloseTo(35.5, 10);
    expect(Number.isInteger(result * 100)).toBe(true);
  });

  it("produces cents-exact conversions that aggregate cleanly", () => {
    const converted = convertWithUsdRates(
      0.1,
      "USD",
      "EUR",
      FALLBACK_USD_RATES,
    );
    expect(converted).toBe(0.09);
    let total = 0;
    for (let index = 0; index < 10; index += 1) {
      total += converted;
    }
    expect(Math.round(total * 100) / 100).toBe(0.9);
  });

  it("returns the amount unchanged when a rate is missing or invalid", () => {
    expect(
      convertWithUsdRates(
        100,
        "USD",
        "EUR",
        { ...FALLBACK_USD_RATES, EUR: 0 },
      ),
    ).toBe(100);
    expect(
      convertWithUsdRates(100, "USD", "EUR", {
        USD: 1,
      } as typeof FALLBACK_USD_RATES),
    ).toBe(100);
  });

  it("keeps same-currency amounts exact", () => {
    expect(convertWithUsdRates(850.99, "USD", "USD", FALLBACK_USD_RATES)).toBe(
      850.99,
    );
  });
});

describe("invoice correctness", () => {
  it("formats invoice numbers sequentially per month", () => {
    expect(invoiceNumber("2026-08", 0)).toBe("INV-2026-08-001");
    expect(invoiceNumber("2026-08", 11)).toBe("INV-2026-08-012");
  });

  it("builds one invoice per income transaction, sorted by date", () => {
    const stay: Stay = {
      id: "stay-1",
      city: "Bangkok",
      country: "Thailand",
      countryCode: "TH",
      startDate: "2026-08-01",
      endDate: "2026-08-31",
      visaType: "visa-free",
      visaDaysLeft: 30,
      budgetCurrency: "USD",
      budgetAmount: 0,
      notes: "",
    };
    const transactions: Transaction[] = [
      {
        id: "tx-2",
        stayId: "stay-1",
        type: "income",
        amount: 200,
        currency: "USD",
        category: "Client A",
        date: "2026-08-10",
        note: "",
      },
      {
        id: "tx-1",
        stayId: "stay-1",
        type: "income",
        amount: 100,
        currency: "USD",
        category: "Client B",
        date: "2026-08-02",
        note: "",
      },
      {
        id: "tx-3",
        stayId: "stay-1",
        type: "expense",
        amount: 50,
        currency: "USD",
        category: "Food",
        date: "2026-08-05",
        note: "",
      },
      {
        id: "tx-4",
        stayId: "stay-1",
        type: "income",
        amount: 300,
        currency: "USD",
        category: "Client C",
        date: "2026-09-01",
        note: "",
      },
    ];
    const invoices = buildIncomeInvoices(transactions, [stay], "2026-08");
    expect(invoices).toHaveLength(2);
    expect(invoices[0].number).toBe("INV-2026-08-001");
    expect(invoices[0].description).toBe("Client B");
    expect(invoices[1].description).toBe("Client A");
  });
});

function memberWith(overrides: Partial<TeamMember> = {}): TeamMember {
  return {
    id: "member-1",
    organizationId: "org-1",
    name: "Alex",
    email: "alex@example.com",
    role: "member",
    status: "active",
    timezone: "America/New_York",
    region: "us",
    workingDays: [1, 2, 3, 4, 5],
    workingHoursStart: "09:00",
    workingHoursEnd: "18:00",
    stays: [],
    ...overrides,
  };
}

describe("team availability across DST transitions", () => {
  it("resolves local time correctly after spring-forward (2026-03-08)", () => {
    const availability = teamAvailability(
      memberWith(),
      new Date("2026-03-08T07:00:00.000Z"),
    );
    expect(availability.localTime).toBe("03:00");
    expect(availability.available).toBe(false);
  });

  it("resolves local time correctly after fall-back (2026-11-02)", () => {
    const availability = teamAvailability(
      memberWith(),
      new Date("2026-11-02T14:30:00.000Z"),
    );
    expect(availability.localTime).toBe("09:30");
    expect(availability.available).toBe(true);
  });

  it("is available at the exact start of working hours", () => {
    const availability = teamAvailability(
      memberWith(),
      new Date("2026-11-02T14:00:00.000Z"),
    );
    expect(availability.localTime).toBe("09:00");
    expect(availability.available).toBe(true);
  });

  it("is not available at the exact end of working hours", () => {
    const availability = teamAvailability(
      memberWith(),
      new Date("2026-11-02T23:00:00.000Z"),
    );
    expect(availability.localTime).toBe("18:00");
    expect(availability.available).toBe(false);
  });

  it("respects weekend days across the transition week", () => {
    const sunday = teamAvailability(
      memberWith(),
      new Date("2026-11-01T14:30:00.000Z"),
    );
    expect(sunday.available).toBe(false);
  });
});