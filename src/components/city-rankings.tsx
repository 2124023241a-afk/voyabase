"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CloudSun,
  Gauge,
  MapPin,
  RefreshCw,
  Shield,
  Sun,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { track } from "@/lib/analytics";
import {
  getCityCoordinates,
  getCityRankInputs,
  getCityRegions,
  rankCities,
  type CityFilters,
  type RankedCity,
} from "@/lib/city-scores";
import { messages } from "@/lib/i18n";
import { STORAGE_KEY } from "@/lib/data-store/local";
import { citySlug } from "@/lib/location-guides";
import { defaultPlanDates, savePendingStay } from "@/lib/tool-import";
import {
  countryName,
  localizeCityName,
  localizeSeason,
  regionLabel,
} from "@/lib/localize";
import {
  airQualityLabel,
  fetchCityWeather,
  weatherLabel,
  type CityWeather,
} from "@/lib/weather";
import type { Language } from "@/lib/types";

interface CityRankingsProps {
  language: Language;
}

export function CityRankings({ language }: CityRankingsProps) {
  const ui = messages(language);
  const inputs = useMemo(() => getCityRankInputs(), []);
  const regions = useMemo(() => getCityRegions(), []);
  const [filters, setFilters] = useState<CityFilters>({});
  const [weather, setWeather] = useState<Map<string, CityWeather>>(new Map());
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [visitedCities, setVisitedCities] = useState<Set<string>>(new Set());
  const [visitedOnly, setVisitedOnly] = useState(false);
  const month = new Date().getMonth() + 1;

  const ranked = useMemo(
    () =>
      rankCities(inputs, month, filters).filter(
        (city) => !visitedOnly || visitedCities.has(city.city),
      ),
    [inputs, month, filters, visitedOnly, visitedCities],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const state = JSON.parse(raw) as {
          stays?: { city?: string }[];
        };
        const cities = new Set<string>();
        for (const stay of state.stays ?? []) {
          if (stay.city?.trim()) cities.add(stay.city.trim());
        }
        setVisitedCities(cities);
      } catch {
        // Ignore malformed local state.
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    void (async () => {
      const entries = await mapLimit(
        inputs,
        3,
        async (city) => {
          const meta = getCityCoordinates(city.city);
          if (!meta) return [city.city, null] as const;
          try {
            const data = await fetchCityWeather(
              meta.latitude,
              meta.longitude,
              controller.signal,
            );
            return [city.city, data] as const;
          } catch {
            return [city.city, null] as const;
          }
        },
      );
      if (cancelled) return;
      const next = new Map<string, CityWeather>();
      for (const [city, data] of entries) {
        if (data) next.set(city, data);
      }
      setWeather(next);
      setLoadingWeather(false);
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [inputs]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-muted-foreground">
            {ui.navCities}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            {ui.citiesTitle}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {ui.citiesHint}
          </p>
        </div>
        <Link
          href="/compare"
          className="inline-flex h-9 items-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          {ui.compareCities}
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-md border border-border bg-card p-3">
        <label className="grid gap-1">
          <span className="text-[11px] font-medium text-muted-foreground">
            {ui.filterBudget}
          </span>
          <select
            value={filters.maxBudgetUsd ?? ""}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                maxBudgetUsd: event.target.value
                  ? Number(event.target.value)
                  : undefined,
              }))
            }
            className="h-8 rounded-md border border-input bg-card px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">{ui.budgetAny}</option>
            <option value="1000">$1,000</option>
            <option value="1500">$1,500</option>
            <option value="2000">$2,000</option>
            <option value="2500">$2,500</option>
          </select>
        </label>

        <label className="grid gap-1">
          <span className="text-[11px] font-medium text-muted-foreground">
            {ui.filterInternet}
          </span>
          <select
            value={filters.minInternetScore ?? ""}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                minInternetScore: event.target.value
                  ? Number(event.target.value)
                  : undefined,
              }))
            }
            className="h-8 rounded-md border border-input bg-card px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">{ui.budgetAny}</option>
            <option value="70">70+</option>
            <option value="80">80+</option>
            <option value="90">90+</option>
          </select>
        </label>

        <label className="grid gap-1">
          <span className="text-[11px] font-medium text-muted-foreground">
            {ui.filterRegion}
          </span>
          <select
            value={filters.region ?? ""}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                region: event.target.value || undefined,
              }))
            }
            className="h-8 rounded-md border border-input bg-card px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">{ui.regionAny}</option>
            {regions.map((region) => (
              <option key={region} value={region}>
                {regionLabel(region, language)}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1">
          <span className="text-[11px] font-medium text-muted-foreground">
            {ui.visitedFilter}
          </span>
          <select
            value={visitedOnly ? "visited" : "all"}
            onChange={(event) =>
              setVisitedOnly(event.target.value === "visited")
            }
            className="h-8 rounded-md border border-input bg-card px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">{ui.visitedAll}</option>
            <option value="visited">{ui.youHaveBeen}</option>
          </select>
        </label>

        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          onClick={() => setFilters({})}
        >
          <RefreshCw className="size-4" />
          {ui.toolReset}
        </Button>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {ranked.map((city, index) => (
          <RankedCityCard
            key={city.city}
            city={city}
            rank={index + 1}
            language={language}
            weather={weather.get(city.city) ?? null}
            visited={visitedCities.has(city.city)}
          />
        ))}
      </div>
      {loadingWeather && ranked.length > 0 && (
        <p className="mt-4 text-xs text-muted-foreground">
          {ui.weatherNow}...
        </p>
      )}
    </div>
  );
}

async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = index++;
      results[current] = await fn(items[current]);
    }
  });
  await Promise.all(workers);
  return results;
}

function RankedCityCard({
  city,
  rank,
  language,
  weather,
  visited,
}: {
  city: RankedCity;
  rank: number;
  language: Language;
  weather: CityWeather | null;
  visited: boolean;
}) {
  const router = useRouter();
  const ui = messages(language);
  const air = airQualityLabel(weather?.usAqi ?? null, language);
  const condition = weatherLabel(weather?.weatherCode ?? null, language);

  function planCity() {
    const dates = defaultPlanDates(30);
    savePendingStay({
      city: city.city,
      country: city.country,
      countryCode: city.countryCode,
      ...dates,
      visaType: "tourist",
      budgetCurrency: "USD",
      budgetAmount: city.monthlyBudgetUsd,
      notes: `Planned from city rankings · ${city.bestSeason}`,
    });
    track("city_plan_stay", { city: city.city });
    router.push("/");
  }

  return (
    <section className="rounded-md border border-border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-foreground text-sm font-semibold text-background">
            {rank}
          </span>
          <div>
            <h2 className="text-base font-semibold">
              <Link
                href={`/cities/${citySlug(city.city)}`}
                className="hover:underline"
              >
                {localizeCityName(city.city, language)}
              </Link>
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {countryName(city.countryCode, language)} ·{" "}
              {regionLabel(city.region, language)}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-semibold tabular-nums">
            {city.scores.total}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {ui.scoreTotal}
          </p>
        </div>
      </div>

      {visited && (
        <Badge variant="active" className="mt-3">
          {ui.youHaveBeen}
        </Badge>
      )}

      {weather?.temperatureC != null && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2">
          <CloudSun className="size-4 text-muted-foreground" />
          <span className="text-sm font-medium tabular-nums">
            {Math.round(weather.temperatureC)}°C
          </span>
          {condition && (
            <span className="text-xs text-muted-foreground">{condition}</span>
          )}
          {air ? (
            <Badge
              variant={
                air.tone === "good"
                  ? "active"
                  : air.tone === "moderate"
                    ? "warning"
                    : "critical"
              }
            >
              {air.label}
            </Badge>
          ) : (
            <span className="text-xs text-muted-foreground">
              {ui.weatherUnavailable}
            </span>
          )}
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        <ScoreBar
          icon={<Wallet className="size-3.5" />}
          label={ui.scoreCost}
          value={city.scores.cost}
          tone={city.scores.cost >= 70 ? "positive" : "warning"}
        />
        <ScoreBar
          icon={<Gauge className="size-3.5" />}
          label={ui.scoreInternet}
          value={city.scores.internet}
          tone="accent"
        />
        <ScoreBar
          icon={<Shield className="size-3.5" />}
          label={ui.scoreSafety}
          value={city.scores.safety}
          tone={city.scores.safety >= 70 ? "positive" : "warning"}
        />
        <ScoreBar
          icon={<Sun className="size-3.5" />}
          label={ui.scoreSeason}
          value={city.scores.season}
          tone="accent"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Wallet className="size-3.5" />
          ${city.monthlyBudgetUsd}
        </span>
        <span className="flex items-center gap-1">
          <Sun className="size-3.5" />
          {localizeSeason(city.bestSeason, language)}
        </span>
      </div>

      <Button className="mt-4 w-full" onClick={planCity}>
        <MapPin className="size-4" />
        {ui.cityPlanStay}
      </Button>
    </section>
  );
}

function ScoreBar({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tone: "positive" | "warning" | "accent";
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
          {icon}
          {label}
        </span>
        <span className="text-xs font-medium tabular-nums">{value}</span>
      </div>
      <Progress value={value} tone={tone} className="mt-1 h-1.5" />
    </div>
  );
}
