import { describe, expect, it } from "vitest";

import {
  cityScore,
  getCityRegions,
  getCityRankInputs,
  rankCities,
  seasonFit,
  type CityRankInput,
} from "./city-scores";

describe("seasonFit", () => {
  it("matches simple and cross-year ranges", () => {
    expect(seasonFit("Nov-Feb", 12)).toBe(true);
    expect(seasonFit("Nov-Feb", 1)).toBe(true);
    expect(seasonFit("Nov-Feb", 3)).toBe(false);
  });

  it("matches compound ranges", () => {
    expect(seasonFit("Mar-May / Oct-Nov", 10)).toBe(true);
    expect(seasonFit("Mar-May / Oct-Nov", 4)).toBe(true);
    expect(seasonFit("Mar-May / Oct-Nov", 7)).toBe(false);
  });
});

describe("cityScore", () => {
  it("weights cost, internet, safety and season", () => {
    const score = cityScore(
      {
        costIndex: 38,
        internetScore: 82,
        safetyIndex: 70,
        bestSeason: "Nov-Feb",
      },
      12,
    );
    expect(score.cost).toBe(62);
    expect(score.internet).toBe(82);
    expect(score.safety).toBe(70);
    expect(score.season).toBe(100);
    expect(score.total).toBe(74);
  });

  it("reduces the season component outside the best window", () => {
    const score = cityScore(
      {
        costIndex: 38,
        internetScore: 82,
        safetyIndex: 70,
        bestSeason: "Nov-Feb",
      },
      6,
    );
    expect(score.season).toBe(60);
    expect(score.total).toBe(70);
  });
});

describe("rankCities", () => {
  const inputs: CityRankInput[] = [
    {
      city: "Cheap",
      country: "A",
      countryCode: "AA",
      costIndex: 30,
      internetScore: 80,
      safetyIndex: 70,
      bestSeason: "Jan-Dec",
      monthlyBudgetUsd: 800,
      region: "Asia",
    },
    {
      city: "Fast",
      country: "B",
      countryCode: "BB",
      costIndex: 60,
      internetScore: 95,
      safetyIndex: 80,
      bestSeason: "Jan-Dec",
      monthlyBudgetUsd: 1800,
      region: "Europe",
    },
    {
      city: "Pricey",
      country: "C",
      countryCode: "CC",
      costIndex: 70,
      internetScore: 60,
      safetyIndex: 50,
      bestSeason: "Jan-Dec",
      monthlyBudgetUsd: 2200,
      region: "Asia",
    },
  ];

  it("sorts by total score descending", () => {
    const ranked = rankCities(inputs, 6);
    expect(ranked[0].city).toBe("Cheap");
    expect(ranked[ranked.length - 1].city).toBe("Pricey");
  });

  it("applies budget, internet and region filters", () => {
    const ranked = rankCities(inputs, 6, {
      maxBudgetUsd: 1500,
      minInternetScore: 75,
      region: "Asia",
    });
    expect(ranked).toHaveLength(1);
    expect(ranked[0].city).toBe("Cheap");
  });
});

describe("city data coverage", () => {
  it("provides rank inputs for every snapshot city", () => {
    const inputs = getCityRankInputs();
    expect(inputs.length).toBeGreaterThanOrEqual(8);
    expect(getCityRegions()).toContain("Asia");
    expect(getCityRegions()).toContain("Europe");
  });
});
