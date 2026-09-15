export interface StorageRiskInput {
  isIos: boolean;
  isStandalone: boolean;
  hasData: boolean;
  dismissed: boolean;
}

export type StorageRiskLevel = "none" | "warn";

export function isIosUserAgent(userAgent: string): boolean {
  if (/iPad|iPhone|iPod/.test(userAgent)) return true;
  // iPadOS 13+ reports a desktop user agent but keeps touch points.
  return /Macintosh/.test(userAgent) && /Mobile/.test(userAgent);
}

export function isSafariUserAgent(userAgent: string): boolean {
  return (
    /Safari/.test(userAgent) &&
    !/Chrome|Chromium|CriOS|EdgiOS|FxiOS|OPiOS|Android/.test(userAgent)
  );
}

export function classifyStorageRisk(
  input: StorageRiskInput,
): StorageRiskLevel {
  if (!input.isIos) return "none";
  if (input.isStandalone) return "none";
  if (!input.hasData) return "none";
  if (input.dismissed) return "none";
  return "warn";
}

export function isInstalledPwa(): boolean {
  if (typeof window === "undefined") return false;
  const standalone = window.matchMedia?.("(display-mode: standalone)")?.matches;
  const iosStandalone = (
    window.navigator as Navigator & { standalone?: boolean }
  ).standalone;
  return Boolean(standalone || iosStandalone);
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined") return false;
  const storage = navigator.storage as
    | (StorageManager & { persist?: () => Promise<boolean> })
    | undefined;
  if (!storage?.persist) return false;
  try {
    return await storage.persist();
  } catch {
    return false;
  }
}