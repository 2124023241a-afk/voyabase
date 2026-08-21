import { describe, expect, it } from "vitest";

import { isValidPushSubscription } from "./web-push";

const valid = {
  endpoint: "https://fcm.googleapis.com/fcm/send/abc123",
  keys: {
    p256dh: "BPx-base64-key",
    auth: "auth-secret",
  },
};

describe("isValidPushSubscription", () => {
  it("accepts a well-formed subscription", () => {
    expect(isValidPushSubscription(valid)).toBe(true);
  });

  it("rejects non-objects", () => {
    expect(isValidPushSubscription(null)).toBe(false);
    expect(isValidPushSubscription("x")).toBe(false);
  });

  it("rejects non-https endpoints", () => {
    expect(
      isValidPushSubscription({ ...valid, endpoint: "http://insecure" }),
    ).toBe(false);
  });

  it("rejects missing keys", () => {
    expect(
      isValidPushSubscription({
        endpoint: valid.endpoint,
        keys: { p256dh: "" },
      }),
    ).toBe(false);
  });
});