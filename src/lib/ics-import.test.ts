import { describe, expect, it } from "vitest";

import {
  guessStayFromEvent,
  parseIcsEvents,
  unescapeIcsText,
  unfoldIcsLines,
} from "./ics-import";

describe("unfoldIcsLines", () => {
  it("joins folded continuation lines", () => {
    const lines = unfoldIcsLines(
      "SUMMARY:Hello\r\n World\r\nDTSTART;VALUE=DATE:20260801\r\n",
    );
    expect(lines[0]).toBe("SUMMARY:HelloWorld");
    expect(lines[1]).toBe("DTSTART;VALUE=DATE:20260801");
  });
});

describe("unescapeIcsText", () => {
  it("unescapes reserved characters and newlines", () => {
    expect(unescapeIcsText("a\\,b\\;c\\\\d")).toBe("a,b;c\\d");
    expect(unescapeIcsText("line1\\nline2")).toBe("line1\nline2");
  });
});

describe("parseIcsEvents", () => {
  const ICS = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "UID:event-1",
    "SUMMARY:Lisbon\\, Portugal",
    "LOCATION:Lisbon",
    "DTSTART;VALUE=DATE:20260801",
    "DTEND;VALUE=DATE:20260811",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:event-2",
    "SUMMARY:Tokyo trip",
    "DTSTART;TZID=Asia/Tokyo:20260901T090000",
    "DTEND;TZID=Asia/Tokyo:20260903T180000",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  it("parses all-day events with an exclusive DTEND", () => {
    const events = parseIcsEvents(ICS);
    const lisbon = events.find((event) => event.uid === "event-1");
    expect(lisbon?.summary).toBe("Lisbon, Portugal");
    expect(lisbon?.location).toBe("Lisbon");
    expect(lisbon?.startDate).toBe("2026-08-01");
    expect(lisbon?.endDate).toBe("2026-08-10");
    expect(lisbon?.allDay).toBe(true);
  });

  it("parses timed events by their date parts", () => {
    const events = parseIcsEvents(ICS);
    const tokyo = events.find((event) => event.uid === "event-2");
    expect(tokyo?.startDate).toBe("2026-09-01");
    expect(tokyo?.endDate).toBe("2026-09-03");
    expect(tokyo?.allDay).toBe(false);
  });

  it("sorts events chronologically", () => {
    const events = parseIcsEvents(ICS);
    expect(events.map((event) => event.uid)).toEqual(["event-1", "event-2"]);
  });

  it("falls back to the start date without a DTEND", () => {
    const events = parseIcsEvents(
      "BEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20260701\r\nSUMMARY:Bangkok\r\nEND:VEVENT",
    );
    expect(events[0].endDate).toBe("2026-07-01");
  });

  it("ignores events without a start date", () => {
    const events = parseIcsEvents(
      "BEGIN:VEVENT\r\nSUMMARY:No date\r\nEND:VEVENT",
    );
    expect(events).toHaveLength(0);
  });
});

function event(location: string, summary: string) {
  return {
    uid: "x",
    summary,
    location,
    startDate: "2026-08-01",
    endDate: "2026-08-10",
    allDay: true,
  };
}

describe("guessStayFromEvent", () => {
  it("matches cities from the location", () => {
    const guess = guessStayFromEvent(event("Lisbon", "Trip"));
    expect(guess?.city).toBe("Lisbon");
    expect(guess?.countryCode).toBe("PT");
  });

  it("matches countries from the summary", () => {
    const guess = guessStayFromEvent(event("", "Portugal vacation"));
    expect(guess?.countryCode).toBe("PT");
  });

  it("matches localized country names", () => {
    expect(
      guessStayFromEvent(event("", "泰国清迈"))?.countryCode,
    ).toBe("TH");
    expect(
      guessStayFromEvent(event("", "日本 旅行"))?.countryCode,
    ).toBe("JP");
  });

  it("matches two-letter country codes", () => {
    const guess = guessStayFromEvent(event("", "PT workation"));
    expect(guess?.countryCode).toBe("PT");
  });

  it("returns null when nothing matches", () => {
    expect(guessStayFromEvent(event("", "Random meeting"))).toBeNull();
  });
});