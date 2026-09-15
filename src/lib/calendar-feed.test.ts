import { describe, expect, it } from "vitest";

import {
  calendarFeedUrl,
  signCalendarToken,
  verifyCalendarToken,
  webcalUrl,
} from "./calendar-feed";

const SECRET = "test-secret-value";

describe("calendar feed tokens", () => {
  it("round-trips a signed token", () => {
    const token = signCalendarToken("user-123", SECRET);
    expect(verifyCalendarToken(token, SECRET)).toBe("user-123");
  });

  it("rejects a token signed with a different secret", () => {
    const token = signCalendarToken("user-123", "other-secret");
    expect(verifyCalendarToken(token, SECRET)).toBeNull();
  });

  it("rejects a tampered user id", () => {
    const token = signCalendarToken("user-123", SECRET);
    const [, mac] = token.split(".");
    const forged = `${Buffer.from("user-999", "utf8").toString("base64url")}.${mac}`;
    expect(verifyCalendarToken(forged, SECRET)).toBeNull();
  });

  it("rejects malformed tokens", () => {
    expect(verifyCalendarToken("", SECRET)).toBeNull();
    expect(verifyCalendarToken("no-dot", SECRET)).toBeNull();
    expect(verifyCalendarToken("a.b.c", SECRET)).toBeNull();
    expect(verifyCalendarToken("..", SECRET)).toBeNull();
  });

  it("produces different tokens for different users", () => {
    expect(signCalendarToken("a", SECRET)).not.toBe(
      signCalendarToken("b", SECRET),
    );
  });
});

describe("feed urls", () => {
  it("builds an http feed url", () => {
    expect(calendarFeedUrl("https://app.example.com", "tok en")).toBe(
      "https://app.example.com/api/calendar/feed?token=tok%20en",
    );
  });

  it("builds a webcal url for calendar apps", () => {
    expect(webcalUrl("https://app.example.com/", "abc")).toBe(
      "webcal://app.example.com/api/calendar/feed?token=abc",
    );
  });
});