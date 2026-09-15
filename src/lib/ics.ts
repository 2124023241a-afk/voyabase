import { addDaysToDate } from "./residency-dates";

export interface IcsEventInput {
  id: string;
  date: string;
  title: string;
  description?: string;
  url?: string;
}

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const chunks: string[] = [];
  let current = "";
  let currentBytes = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (currentBytes + bytes > 74) {
      chunks.push(current);
      current = char;
      currentBytes = bytes;
    } else {
      current += char;
      currentBytes += bytes;
    }
  }
  if (current) chunks.push(current);
  return chunks
    .map((chunk, index) => (index === 0 ? chunk : ` ${chunk}`))
    .join("\r\n");
}

function icsDate(date: string): string {
  return date.replace(/-/g, "");
}

function icsTimestamp(now: Date): string {
  return now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function sanitizeUid(value: string): string {
  return value.replace(/[^A-Za-z0-9_-]/g, "-");
}

export function buildIcs(
  events: IcsEventInput[],
  now: Date = new Date(),
): string {
  const stamp = icsTimestamp(now);
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Voyabase//Compliance Calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Voyabase compliance calendar",
  ];

  for (const event of events) {
    lines.push("BEGIN:VEVENT");
    lines.push(
      `UID:${sanitizeUid(event.id)}-${icsDate(event.date)}@voyabase.local`,
    );
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART;VALUE=DATE:${icsDate(event.date)}`);
    lines.push(`DTEND;VALUE=DATE:${icsDate(addDaysToDate(event.date, 1))}`);
    lines.push(`SUMMARY:${escapeIcsText(event.title)}`);
    if (event.description) {
      lines.push(`DESCRIPTION:${escapeIcsText(event.description)}`);
    }
    if (event.url) {
      lines.push(`URL:${escapeIcsText(event.url)}`);
    }
    lines.push("TRANSP:TRANSPARENT");
    for (const trigger of ["-P7D", "-P1D"]) {
      lines.push("BEGIN:VALARM");
      lines.push(`TRIGGER:${trigger}`);
      lines.push("ACTION:DISPLAY");
      lines.push(`DESCRIPTION:${escapeIcsText(event.title)}`);
      lines.push("END:VALARM");
    }
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
}

export function icsFileName(today: string): string {
  return `voyabase-compliance-${today}.ics`;
}