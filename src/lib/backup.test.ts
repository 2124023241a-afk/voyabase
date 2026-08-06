import { describe, expect, it } from "vitest";

import {
  backupFileName,
  parseBackup,
  serializeBackup,
} from "./backup";
import type { NomadState } from "./data-store";

const state: NomadState = {
  version: 3,
  stays: [],
  transactions: [],
  settings: {
    defaultCurrency: "USD",
    displayTimezone: "UTC",
    language: "en",
    region: "global",
  },
};

describe("backup utilities", () => {
  it("serializes and restores state", () => {
    const text = serializeBackup(state);
    const restored = parseBackup(text);
    expect(restored).toEqual(state);
  });

  it("generates a dated backup filename", () => {
    expect(backupFileName()).toMatch(/^nomad-os-backup-\d{4}-\d{2}-\d{2}\.json$/);
  });

  it("rejects malformed backup files", () => {
    expect(() => parseBackup("not json")).toThrow();
    expect(() => parseBackup('{"stays":[]}')).toThrow();
  });
});
