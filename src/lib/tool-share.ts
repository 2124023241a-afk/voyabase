import { TAX_RESIDENCY_COUNTRIES } from "./tool-calculators";

export const TOOL_SHARE_PARAM = "plan";
export const TOOL_SHARE_VERSION = 1;
export const MAX_TOOL_SHARE_STAYS = 20;
export const MAX_TOOL_SHARE_PARAM_LENGTH = 2048;

export interface SharedToolStay {
  startDate: string;
  endDate: string;
}

export interface SharedFeieStay extends SharedToolStay {
  inUS: boolean;
}

export type ToolShareState =
  | {
      version: typeof TOOL_SHARE_VERSION;
      tool: "schengen";
      stays: SharedToolStay[];
    }
  | {
      version: typeof TOOL_SHARE_VERSION;
      tool: "tax-residency";
      countryCode: string;
      stays: SharedToolStay[];
    }
  | {
      version: typeof TOOL_SHARE_VERSION;
      tool: "feie";
      stays: SharedFeieStay[];
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function parseStays(
  value: unknown,
  includeUsMarker: boolean,
): SharedToolStay[] | SharedFeieStay[] | null {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > MAX_TOOL_SHARE_STAYS
  ) {
    return null;
  }

  const stays: Array<SharedToolStay | SharedFeieStay> = [];
  for (const item of value) {
    if (!isRecord(item)) return null;
    if (
      !isIsoDate(item.startDate) ||
      !isIsoDate(item.endDate) ||
      item.endDate < item.startDate
    ) {
      return null;
    }
    if (includeUsMarker && typeof item.inUS !== "boolean") return null;
    stays.push({
      startDate: item.startDate,
      endDate: item.endDate,
      ...(includeUsMarker ? { inUS: item.inUS as boolean } : {}),
    });
  }
  return stays;
}

function toBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(value: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    const base64 =
      value.replace(/-/g, "+").replace(/_/g, "/") +
      "=".repeat((4 - (value.length % 4)) % 4);
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (character) =>
      character.charCodeAt(0),
    );
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export function encodeToolShareState(state: ToolShareState): string {
  return toBase64Url(JSON.stringify(state));
}

export function decodeToolShareState(
  value: string | null | undefined,
): ToolShareState | null {
  if (
    !value ||
    value.length > MAX_TOOL_SHARE_PARAM_LENGTH
  ) {
    return null;
  }

  const decoded = fromBase64Url(value);
  if (!decoded) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(decoded) as unknown;
  } catch {
    return null;
  }
  if (!isRecord(parsed) || parsed.version !== TOOL_SHARE_VERSION) {
    return null;
  }

  if (parsed.tool === "schengen") {
    const stays = parseStays(parsed.stays, false);
    if (!stays) return null;
    return {
      version: TOOL_SHARE_VERSION,
      tool: "schengen",
      stays: stays as SharedToolStay[],
    };
  }

  if (parsed.tool === "tax-residency") {
    if (
      typeof parsed.countryCode !== "string" ||
      !TAX_RESIDENCY_COUNTRIES.some(
        (country) => country.code === parsed.countryCode,
      )
    ) {
      return null;
    }
    const stays = parseStays(parsed.stays, false);
    if (!stays) return null;
    return {
      version: TOOL_SHARE_VERSION,
      tool: "tax-residency",
      countryCode: parsed.countryCode,
      stays: stays as SharedToolStay[],
    };
  }

  if (parsed.tool === "feie") {
    const stays = parseStays(parsed.stays, true);
    if (!stays) return null;
    return {
      version: TOOL_SHARE_VERSION,
      tool: "feie",
      stays: stays as SharedFeieStay[],
    };
  }

  return null;
}
