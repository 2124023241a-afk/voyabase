import { getCitySnapshots } from "./location-guides";
import { COUNTRIES } from "./localize";
import { addDaysToDate } from "./residency-dates";

const COUNTRY_NAMES: Array<{ code: string; name: string }> = Object.entries(
  COUNTRIES,
).map(([code, names]) => ({ code, name: names.en }));

const COUNTRY_ALIASES: Array<{ code: string; alias: string }> = Object.entries(
  COUNTRIES,
).flatMap(([code, names]) =>
  [names.en, names.zh, names.ja].map((alias) => ({ code, alias })),
);

let cachedCities: Array<{ city: string; countryCode: string }> | null = null;

function cityList(): Array<{ city: string; countryCode: string }> {
  if (!cachedCities) {
    cachedCities = getCitySnapshots().map((snapshot) => ({
      city: snapshot.city,
      countryCode: snapshot.countryCode,
    }));
  }
  return cachedCities;
}

export interface ParsedIcsEvent {
  uid: string;
  summary: string;
  location: string;
  startDate: string;
  endDate: string;
  allDay: boolean;
}

export interface GuessedStay {
  city: string;
  country: string;
  countryCode: string;
}

export function unfoldIcsLines(text: string): string[] {
  const raw = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const lines: string[] = [];
  for (const line of raw) {
    if (line.startsWith(" ") || line.startsWith("\t")) {
      if (lines.length > 0) {
        lines[lines.length - 1] += line.slice(1);
      }
      continue;
    }
    lines.push(line);
  }
  return lines;
}

export function unescapeIcsText(value: string): string {
  let result = "";
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    if (char !== "\\") {
      result += char;
      continue;
    }
    const next = value[index + 1];
    if (next === "n" || next === "N") {
      result += "\n";
      index += 1;
    } else if (next === "," || next === ";" || next === "\\") {
      result += next;
      index += 1;
    } else {
      result += char;
    }
  }
  return result;
}

function parseIcsDate(value: string): { date: string; hasTime: boolean } | null {
  const match = value.trim().match(/^(\d{4})(\d{2})(\d{2})(T\d{6}Z?)?/);
  if (!match) return null;
  return {
    date: `${match[1]}-${match[2]}-${match[3]}`,
    hasTime: Boolean(match[4]),
  };
}

function propertyValue(line: string): { name: string; value: string } | null {
  const colon = line.indexOf(":");
  if (colon < 0) return null;
  const left = line.slice(0, colon);
  const value = line.slice(colon + 1);
  const name = left.split(";")[0]?.toUpperCase() ?? "";
  return { name, value };
}

export function parseIcsEvents(text: string): ParsedIcsEvent[] {
  const lines = unfoldIcsLines(text);
  const events: ParsedIcsEvent[] = [];
  let current: {
    uid?: string;
    summary?: string;
    location?: string;
    start?: { date: string; hasTime: boolean };
    end?: { date: string; hasTime: boolean };
  } | null = null;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      current = {};
      continue;
    }
    if (line === "END:VEVENT") {
      if (current?.start) {
        const allDay = !current.start.hasTime;
        let endDate = current.start.date;
        if (current.end) {
          endDate = allDay
            ? addDaysToDate(current.end.date, -1)
            : current.end.date;
        }
        if (endDate < current.start.date) endDate = current.start.date;
        events.push({
          uid: current.uid ?? "",
          summary: unescapeIcsText(current.summary ?? "").trim(),
          location: unescapeIcsText(current.location ?? "").trim(),
          startDate: current.start.date,
          endDate,
          allDay,
        });
      }
      current = null;
      continue;
    }
    if (!current) continue;

    const property = propertyValue(line);
    if (!property) continue;
    if (property.name === "UID") current.uid = property.value.trim();
    if (property.name === "SUMMARY") current.summary = property.value;
    if (property.name === "LOCATION") current.location = property.value;
    if (property.name === "DTSTART") {
      const parsed = parseIcsDate(property.value);
      if (parsed) current.start = parsed;
    }
    if (property.name === "DTEND") {
      const parsed = parseIcsDate(property.value);
      if (parsed) current.end = parsed;
    }
  }

  return events.sort((a, b) => a.startDate.localeCompare(b.startDate));
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff\u3040-\u30ff\s-]/g, " ");
}

export function guessStayFromEvent(event: ParsedIcsEvent): GuessedStay | null {
  const haystack = normalize(`${event.location} ${event.summary}`);
  if (!haystack.trim()) return null;

  const sortedCities = [...cityList()].sort(
    (a, b) => b.city.length - a.city.length,
  );
  for (const city of sortedCities) {
    const candidates = [city.city, city.city.replace(/-/g, " ")].map(
      (value) => normalize(value),
    );
    if (candidates.some((value) => value && haystack.includes(value))) {
      return {
        city: city.city,
        country: countryNameFor(city.countryCode),
        countryCode: city.countryCode,
      };
    }
  }

  for (const entry of COUNTRY_ALIASES) {
    const alias = normalize(entry.alias);
    if (alias && haystack.includes(alias)) {
      return {
        city: countryNameFor(entry.code),
        country: countryNameFor(entry.code),
        countryCode: entry.code,
      };
    }
  }

  const codeMatch = haystack
    .toUpperCase()
    .match(/\b([A-Z]{2})\b/);
  if (codeMatch) {
    const match = COUNTRY_NAMES.find((entry) => entry.code === codeMatch[1]);
    if (match) {
      return {
        city: match.name,
        country: match.name,
        countryCode: match.code,
      };
    }
  }

  return null;
}

function countryNameFor(countryCode: string): string {
  return (
    COUNTRY_NAMES.find((entry) => entry.code === countryCode)?.name ??
    countryCode
  );
}