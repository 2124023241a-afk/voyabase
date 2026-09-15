import { describe, expect, it } from "vitest";

import {
  classifyStorageRisk,
  isIosUserAgent,
  isSafariUserAgent,
} from "./storage-risk";

const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const IPAD_DESKTOP_MODE =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const MAC_SAFARI =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const CHROME_ANDROID =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Mobile Safari/537.36";
const IPHONE_CHROME =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/125.0 Mobile/15E148 Safari/604.1";

describe("isIosUserAgent", () => {
  it("detects iPhone and iPad", () => {
    expect(isIosUserAgent(IPHONE_SAFARI)).toBe(true);
    expect(isIosUserAgent(IPAD_DESKTOP_MODE)).toBe(true);
  });

  it("ignores desktop and Android", () => {
    expect(isIosUserAgent(MAC_SAFARI)).toBe(false);
    expect(isIosUserAgent(CHROME_ANDROID)).toBe(false);
  });
});

describe("isSafariUserAgent", () => {
  it("detects Safari but not Chrome on iOS", () => {
    expect(isSafariUserAgent(IPHONE_SAFARI)).toBe(true);
    expect(isSafariUserAgent(IPHONE_CHROME)).toBe(false);
  });
});

describe("classifyStorageRisk", () => {
  const base = {
    isIos: true,
    isStandalone: false,
    hasData: true,
    dismissed: false,
  };

  it("warns on iOS Safari with data and no install", () => {
    expect(classifyStorageRisk(base)).toBe("warn");
  });

  it("stays silent on desktop", () => {
    expect(classifyStorageRisk({ ...base, isIos: false })).toBe("none");
  });

  it("stays silent when installed to the home screen", () => {
    expect(classifyStorageRisk({ ...base, isStandalone: true })).toBe("none");
  });

  it("stays silent before there is user data", () => {
    expect(classifyStorageRisk({ ...base, hasData: false })).toBe("none");
  });

  it("respects dismissal", () => {
    expect(classifyStorageRisk({ ...base, dismissed: true })).toBe("none");
  });
});