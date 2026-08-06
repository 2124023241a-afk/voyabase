import { describe, expect, it } from "vitest";

import { messages } from "./i18n";

describe("i18n dictionaries", () => {
  it("provides a non-empty value for every UI key in en, zh and ja", () => {
    const en = messages("en");
    const zh = messages("zh");
    const ja = messages("ja");
    const keys = Object.keys(en) as Array<keyof typeof en>;

    for (const key of keys) {
      expect(en[key].trim().length).toBeGreaterThan(0);
      expect(zh[key].trim().length).toBeGreaterThan(0);
      expect(ja[key].trim().length).toBeGreaterThan(0);
    }
  });
});
