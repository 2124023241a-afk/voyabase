import { describe, expect, it } from "vitest";

import {
  countryName,
  displayPlace,
  localizeCityName,
  localizeSeason,
  regionLabel,
} from "./localize";

describe("localized names", () => {
  it("translates country names", () => {
    expect(countryName("TH", "zh")).toBe("泰国");
    expect(countryName("PT", "ja")).toBe("ポルトガル");
    expect(countryName("JP", "en")).toBe("Japan");
    expect(countryName("XX", "zh")).toBe("XX");
  });

  it("translates regions", () => {
    expect(regionLabel("Asia", "zh")).toBe("亚洲");
    expect(regionLabel("Europe", "ja")).toBe("ヨーロッパ");
    expect(regionLabel("Africa", "en")).toBe("Africa");
    expect(regionLabel("Unknown", "zh")).toBe("Unknown");
  });

  it("localizes season month abbreviations", () => {
    expect(localizeSeason("Nov-Feb", "zh")).toBe("11月-2月");
    expect(localizeSeason("Mar-May / Oct-Nov", "ja")).toBe(
      "3月-5月 / 10月-11月",
    );
    expect(localizeSeason("Nov-Feb", "en")).toBe("Nov-Feb");
  });

  it("localizes known city names and keeps others as-is", () => {
    expect(localizeCityName("Chiang Mai", "zh")).toBe("清迈");
    expect(localizeCityName("Tokyo", "ja")).toBe("東京");
    expect(localizeCityName("Lisbon", "en")).toBe("Lisbon");
    expect(localizeCityName("Somewhere Else", "zh")).toBe("Somewhere Else");
  });

  it("renders a localized place label with country fallback", () => {
    expect(
      displayPlace(
        {
          city: "Chiang Mai",
          country: "Thailand",
          countryCode: "TH",
        },
        "zh",
      ),
    ).toBe("清迈, 泰国");
    expect(
      displayPlace(
        {
          city: "Custom Town",
          country: "Custom Land",
          countryCode: "XX",
        },
        "zh",
      ),
    ).toBe("Custom Town, Custom Land");
  });
});
