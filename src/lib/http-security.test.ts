import { afterEach, describe, expect, it, vi } from "vitest";

import { clientIp, rateLimit } from "./http-security";

describe("clientIp", () => {
  it("takes the first forwarded IP when valid", () => {
    const request = new Request("http://localhost/api/x", {
      headers: { "x-forwarded-for": "203.0.113.9, 10.0.0.1" },
    });
    expect(clientIp(request)).toBe("203.0.113.9");
  });

  it("rejects forged non-IP values in x-forwarded-for", () => {
    const request = new Request("http://localhost/api/x", {
      headers: { "x-forwarded-for": "not-an-ip" },
    });
    expect(clientIp(request)).toBe("");
  });

  it("falls back to x-real-ip when x-forwarded-for is malformed", () => {
    const request = new Request("http://localhost/api/x", {
      headers: {
        "x-forwarded-for": "garbage",
        "x-real-ip": "198.51.100.7",
      },
    });
    expect(clientIp(request)).toBe("198.51.100.7");
  });

  it("accepts IPv6 addresses", () => {
    const request = new Request("http://localhost/api/x", {
      headers: { "x-forwarded-for": "2001:db8::1" },
    });
    expect(clientIp(request)).toBe("2001:db8::1");
  });

  it("rejects out-of-range octets", () => {
    const request = new Request("http://localhost/api/x", {
      headers: { "x-forwarded-for": "999.1.1.1" },
    });
    expect(clientIp(request)).toBe("");
  });
});

describe("rateLimit", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests up to the limit", () => {
    for (let index = 0; index < 3; index += 1) {
      expect(rateLimit("k", 3, 1000)).toBe(true);
    }
    expect(rateLimit("k", 3, 1000)).toBe(false);
  });

  it("reopens the window after it expires", () => {
    vi.useFakeTimers();
    for (let index = 0; index < 3; index += 1) {
      rateLimit("k2", 3, 1000);
    }
    expect(rateLimit("k2", 3, 1000)).toBe(false);
    vi.advanceTimersByTime(1001);
    expect(rateLimit("k2", 3, 1000)).toBe(true);
  });

  it("tracks keys independently", () => {
    expect(rateLimit("a", 1, 1000)).toBe(true);
    expect(rateLimit("b", 1, 1000)).toBe(true);
    expect(rateLimit("a", 1, 1000)).toBe(false);
  });
});