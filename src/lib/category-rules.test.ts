import { describe, expect, it } from "vitest";

import { categorizeDescription } from "./category-rules";

describe("categorizeDescription", () => {
  it("uses expanded merchant keywords", () => {
    expect(categorizeDescription("Starbucks latte", "expense")).toBe("Food");
    expect(categorizeDescription("Regus monthly desk", "expense")).toBe(
      "Coworking",
    );
    expect(categorizeDescription("Lufthansa LH123", "expense")).toBe(
      "Flights",
    );
    expect(categorizeDescription("Wise transfer", "income")).toBe("Income");
  });

  it("prefers remembered overrides over defaults", () => {
    const overrides = { "my gym": "Coworking" };
    expect(categorizeDescription("My gym membership", "expense")).toBe(
      "Other",
    );
    expect(
      categorizeDescription("My gym membership", "expense", overrides),
    ).toBe("Coworking");
  });

  it("falls back to Other for unknown expenses", () => {
    expect(categorizeDescription("mystery charge", "expense")).toBe("Other");
  });
});