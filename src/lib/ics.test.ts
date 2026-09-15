import { describe, expect, it } from "vitest";

import {
  buildIcs,
  escapeIcsText,
  foldIcsLine,
  icsFileName,
} from "./ics";

describe("escapeIcsText", () => {
  it("escapes reserved characters", () => {
    expect(escapeIcsText("a,b;c\\d")).toBe("a\\,b\\;c\\\\d");
  });

  it("escapes newlines", () => {
    expect(escapeIcsText("line1\nline2")).toBe("line1\\nline2");
  });
});

describe("foldIcsLine", () => {
  it("keeps short lines unchanged", () => {
    expect(foldIcsLine("SUMMARY:short")).toBe("SUMMARY:short");
  });

  it("folds long lines at 75 octets with a leading space", () => {
    const folded = foldIcsLine(`SUMMARY:${"x".repeat(200)}`);
    const parts = folded.split("\r\n");
    expect(parts.length).toBeGreaterThan(1);
    for (const part of parts.slice(1)) {
      expect(part.startsWith(" ")).toBe(true);
    }
  });

  it("counts multi-byte characters by bytes", () => {
    const folded = foldIcsLine(`SUMMARY:${"日".repeat(40)}`);
    for (const part of folded.split("\r\n")) {
      expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
    }
  });
});

describe("buildIcs", () => {
  const now = new Date("2026-09-15T09:00:00.000Z");

  it("produces a valid all-day VCALENDAR", () => {
    const ics = buildIcs(
      [
        {
          id: "visa:stay-1",
          date: "2026-11-15",
          title: "Visa expires · Portugal",
          description: "Tracked 74 of 90 days",
          url: "https://example.com/itinerary",
        },
      ],
      now,
    );
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART;VALUE=DATE:20261115");
    expect(ics).toContain("DTEND;VALUE=DATE:20261116");
    expect(ics).toContain("SUMMARY:Visa expires · Portugal");
    expect(ics).toContain("DTSTAMP:20260915T090000Z");
    expect(ics).toContain("BEGIN:VALARM");
  });

  it("emits one VEVENT per event with unique UIDs", () => {
    const ics = buildIcs(
      [
        { id: "a", date: "2026-10-01", title: "A" },
        { id: "b", date: "2026-10-02", title: "B" },
      ],
      now,
    );
    const events = ics.match(/BEGIN:VEVENT/g) ?? [];
    expect(events).toHaveLength(2);
    const uids = ics.match(/UID:[^\r\n]+/g) ?? [];
    expect(new Set(uids).size).toBe(2);
  });

  it("handles month and year boundaries", () => {
    const ics = buildIcs(
      [{ id: "x", date: "2026-12-31", title: "Year end" }],
      now,
    );
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231");
    expect(ics).toContain("DTEND;VALUE=DATE:20270101");
  });
});

describe("icsFileName", () => {
  it("names the file by date", () => {
    expect(icsFileName("2026-09-15")).toBe("voyabase-compliance-2026-09-15.ics");
  });
});