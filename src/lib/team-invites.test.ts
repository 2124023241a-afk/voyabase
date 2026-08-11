import { describe, expect, it } from "vitest";

import {
  createInviteToken,
  inviteExpiry,
  isValidWorkingHours,
  isInviteAcceptable,
  normalizeRegion,
  normalizeWorkingDays,
  normalizeSharedFields,
} from "./team-invites";

describe("team invites", () => {
  it("expires after seven days", () => {
    const now = new Date("2026-08-10T00:00:00.000Z");
    const expiry = inviteExpiry(now);
    expect(expiry).toBe("2026-08-17T00:00:00.000Z");
    expect(
      isInviteAcceptable("pending", expiry, new Date("2026-08-16T00:00:00.000Z")),
    ).toBe(true);
    expect(
      isInviteAcceptable("pending", expiry, new Date("2026-08-18T00:00:00.000Z")),
    ).toBe(false);
  });

  it("rejects revoked and accepted invites", () => {
    expect(
      isInviteAcceptable(
        "revoked",
        inviteExpiry(new Date("2026-08-10T00:00:00.000Z")),
        new Date("2026-08-11T00:00:00.000Z"),
      ),
    ).toBe(false);
    expect(
      isInviteAcceptable(
        "accepted",
        inviteExpiry(new Date("2026-08-10T00:00:00.000Z")),
        new Date("2026-08-11T00:00:00.000Z"),
      ),
    ).toBe(false);
  });

  it("normalizes shared fields and generates unique tokens", () => {
    expect(
      normalizeSharedFields([
        "timezone",
        "transactions",
        "timezone",
        "availability",
      ]),
    ).toEqual(["timezone", "availability"]);
    expect(createInviteToken()).not.toBe(createInviteToken());
  });

  it("normalizes working days and regions", () => {
    expect(normalizeWorkingDays([1, 1, 2, 9, -1])).toEqual([1, 2]);
    expect(normalizeWorkingDays("bad")).toEqual([1, 2, 3, 4, 5]);
    expect(normalizeRegion("eu")).toBe("eu");
    expect(normalizeRegion("invalid")).toBe("global");
  });

  it("validates working hours", () => {
    expect(isValidWorkingHours("09:30")).toBe(true);
    expect(isValidWorkingHours("24:00")).toBe(false);
    expect(isValidWorkingHours("9:30")).toBe(false);
  });
});
