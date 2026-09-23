import { describe, expect, it } from "vitest";

import {
  decodeToolShareState,
  encodeToolShareState,
  type ToolShareState,
} from "./tool-share";

describe("tool share state", () => {
  it("round-trips a multi-stay Schengen plan", () => {
    const state: ToolShareState = {
      version: 1,
      tool: "schengen",
      stays: [
        { startDate: "2026-06-01", endDate: "2026-06-30" },
        { startDate: "2026-08-01", endDate: "2026-08-10" },
      ],
    };

    expect(decodeToolShareState(encodeToolShareState(state))).toEqual(state);
  });

  it("round-trips a country-specific tax residency plan", () => {
    const state: ToolShareState = {
      version: 1,
      tool: "tax-residency",
      countryCode: "PT",
      stays: [{ startDate: "2026-01-01", endDate: "2026-02-01" }],
    };

    expect(decodeToolShareState(encodeToolShareState(state))).toEqual(state);
  });

  it("preserves the US marker for FEIE stays", () => {
    const state: ToolShareState = {
      version: 1,
      tool: "feie",
      stays: [
        { startDate: "2026-01-01", endDate: "2026-03-01", inUS: false },
        { startDate: "2026-04-01", endDate: "2026-04-10", inUS: true },
      ],
    };

    expect(decodeToolShareState(encodeToolShareState(state))).toEqual(state);
  });

  it("rejects malformed, unsupported and invalid payloads", () => {
    const invalidStates = [
      "",
      "not-base64!",
      encodeToolShareState({
        version: 1,
        tool: "schengen",
        stays: [{ startDate: "2026-02-30", endDate: "2026-03-01" }],
      }),
      encodeToolShareState({
        version: 1,
        tool: "tax-residency",
        countryCode: "XX",
        stays: [{ startDate: "2026-01-01", endDate: "2026-02-01" }],
      }),
      Buffer.from(
        JSON.stringify({
          version: 1,
          tool: "unknown",
          stays: [
            { startDate: "2026-01-01", endDate: "2026-03-01", inUS: true },
          ],
        }),
      ).toString("base64url"),
    ];

    for (const value of invalidStates) {
      expect(decodeToolShareState(value)).toBeNull();
    }
  });

  it("rejects plans above the stay and URL length limits", () => {
    const tooManyStays: ToolShareState = {
      version: 1,
      tool: "schengen",
      stays: Array.from({ length: 21 }, (_, index) => ({
        startDate: "2026-01-01",
        endDate: `2026-01-${String((index % 9) + 1).padStart(2, "0")}`,
      })),
    };

    expect(
      decodeToolShareState(encodeToolShareState(tooManyStays)),
    ).toBeNull();
    expect(decodeToolShareState("a".repeat(2049))).toBeNull();
  });
});
