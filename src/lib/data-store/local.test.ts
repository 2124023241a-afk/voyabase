import { describe, expect, it } from "vitest";

import { seedState } from "./local";
import { dashboardSummary, stayStatus } from "../stay-utils";
import type { NomadState } from "./types";

describe("seedState", () => {
  it("keeps the starter workspace relevant to the provided date", () => {
    const today = new Date("2026-12-05T12:00:00.000Z");
    const state = seedState(today);
    const summary = dashboardSummary(state.stays, "2026-12-05");

    expect(summary.activeStay?.city).toBe("Chiang Mai");
    expect(summary.nextStay?.city).toBe("Lisbon");
    expect(summary.next30Count).toBe(1);
    expect(state.stays.every((stay) => stay.sample)).toBe(true);
    expect(
      state.stays.find((stay) => stay.id === "stay-tokyo") &&
        stayStatus(
          state.stays.find((stay) => stay.id === "stay-tokyo")!,
          "2026-12-05",
        ),
    ).toBe("ended");
  });

  it("removes sample records without removing personal records", async () => {
    const localStoreModule = (await import("./local")) as typeof import("./local") & {
      clearSampleData: (state: NomadState) => NomadState;
    };
    const seeded = seedState(new Date("2026-12-05T12:00:00.000Z"));
    const personalStay = {
      ...seeded.stays[0],
      id: "stay-personal",
      city: "Da Nang",
      sample: false,
    };
    const personalTransaction = {
      ...seeded.transactions[0],
      id: "tx-personal",
      stayId: personalStay.id,
      sample: false,
    };

    const next = localStoreModule.clearSampleData({
      ...seeded,
      stays: [...seeded.stays, personalStay],
      transactions: [...seeded.transactions, personalTransaction],
    });

    expect(next.stays.map((stay) => stay.id)).toEqual(["stay-personal"]);
    expect(next.transactions.map((transaction) => transaction.id)).toEqual([
      "tx-personal",
    ]);
    expect(next.deletedStayIds).toEqual(
      expect.arrayContaining(seeded.stays.map((stay) => stay.id)),
    );
    expect(next.deletedTransactionIds).toEqual(
      expect.arrayContaining(seeded.transactions.map((transaction) => transaction.id)),
    );
    expect(next.deletedMemberIds).toEqual(
      expect.arrayContaining((seeded.teamMembers ?? []).map((member) => member.id)),
    );
  });
});
