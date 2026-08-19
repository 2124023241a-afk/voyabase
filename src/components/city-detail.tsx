"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  CloudSun,
  Gauge,
  MapPin,
  Shield,
  Sun,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import {
  getCityCoordinates,
  getCityDataUpdatedAt,
  getCityRankInputs,
  getCityTrend,
  rankCities,
} from "@/lib/city-scores";
import { formatDate } from "@/lib/format";
import { messages, visaTypeLabel } from "@/lib/i18n";
import {
  findCityBySlug,
  getLocationGuide,
  citySlug,
} from "@/lib/location-guides";
import {
  countryName,
  localizeCityName,
  localizeSeason,
  regionLabel,
} from "@/lib/localize";
import { VISA_RULES } from "@/lib/visa";
import { defaultPlanDates, savePendingStay } from "@/lib/tool-import";
import {
  airQualityLabel,
  fetchCityForecast,
  fetchCityWeather,
  weatherLabel,
  type ForecastDay,
  type CityWeather,
} from "@/lib/weather";
import type { Language, VisaType } from "@/lib/types";

interface CityDetailProps {
  slug: string;
  language: Language;
}

export function CityDetail({ slug, language }: CityDetailProps) {
  const router = useRouter();
  const ui = messages(language);
  const found = useMemo(() => findCityBySlug(slug), [slug]);
  const [weather, setWeather] = useState<CityWeather | null>(null);

  useEffect(() => {
    if (!found) return;
    let cancelled = false;
    const coordinates = getCityCoordinates(found.city);
    if (!coordinates) return;
    void fetchCityWeather(coordinates.latitude, coordinates.longitude).then(
      (data) => {
        if (!cancelled) setWeather(data);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [found]);

  function planStayHere() {
    if (!found) return;
    const dates = defaultPlanDates(30);
    const localGuide = getLocationGuide(
      { city: found.city, countryCode: found.countryCode },
      language,
    );
    savePendingStay({
      city: found.city,
      country:
        localGuide.country || countryName(found.countryCode, "en"),
      countryCode: found.countryCode,
      ...dates,
      visaType: "tourist",
      budgetCurrency: "USD",
      budgetAmount: localGuide.snapshot?.monthlyBudgetUsd ?? 0,
      notes: localGuide.snapshot?.timezone
        ? `Planned from city guide · ${localGuide.snapshot.timezone}`
        : "Planned from city guide",
    });
    track("city_plan_stay", { city: found.city });
    router.push("/");
  }

  const guide = useMemo(
    () =>
      getLocationGuide(
        {
          city: found?.city ?? "",
          countryCode: found?.countryCode ?? "",
        },
        language,
      ),
    [found?.city, found?.countryCode, language],
  );
  const ranked = useMemo(
    () => rankCities(getCityRankInputs(), new Date().getMonth() + 1),
    [],
  );

  if (!found) {
    return <p className="text-sm text-muted-foreground">{ui.cityNotPublished}</p>;
  }

  const coordinates = getCityCoordinates(found.city);
  const current = ranked.find((city) => city.city === found.city);
  const related = ranked
    .filter((city) => city.city !== found.city)
    .slice(0, 3);
  const air = airQualityLabel(weather?.usAqi ?? null, language);
  const condition = weatherLabel(weather?.weatherCode ?? null, language);
  const visaRules = VISA_RULES[found.countryCode.toUpperCase()] ?? {};
  const visaEntries = Object.entries(visaRules) as [VisaType, number][];
  const inSeason =
    current?.scores.season === 100 && current != null;
  const trend = getCityTrend(found.city);
  const trendLabel =
    trend === "rising"
      ? ui.trendRising
      : trend === "cooling"
        ? ui.trendCooling
        : ui.trendStable;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <MapPin className="size-3.5" />
            {regionLabel(current?.region ?? "Asia", language)}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            {localizeCityName(found.city, language)}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {countryName(found.countryCode, language)} ·{" "}
            {found.countryCode}
          </p>
          <div className="mt-2 flex gap-2">
            <Badge
              variant={
                trend === "rising"
                  ? "active"
                  : trend === "cooling"
                    ? "ended"
                    : "outline"
              }
            >
              {trendLabel}
            </Badge>
            {inSeason && <Badge variant="warning">{ui.cityVisitNow}</Badge>}
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          {current && (
            <div className="flex items-center gap-2">
              <p className="text-3xl font-semibold tabular-nums">
                {current.scores.total}
              </p>
              <div>
                <p className="text-[11px] text-muted-foreground">
                  {ui.cityNomadScore}
                </p>
              </div>
            </div>
          )}
          {weather?.temperatureC != null && (
            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-1.5 text-sm">
              <CloudSun className="size-4 text-muted-foreground" />
              <span className="font-medium tabular-nums">
                {Math.round(weather.temperatureC)}°C
              </span>
              {condition && (
                <span className="text-xs text-muted-foreground">
                  {condition}
                </span>
              )}
              {air && <Badge variant="active">{air.label}</Badge>}
            </div>
          )}
          <Button className="w-full sm:w-auto" onClick={planStayHere}>
            <MapPin className="size-4" />
            {ui.cityPlanStay}
          </Button>
        </div>
      </div>

      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">
        {guide.summary}
      </p>

      {guide.snapshot && (
        <div className="mt-6 grid gap-3 rounded-md border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
          <SnapshotItem
            icon={<Wallet className="size-4" />}
            label={ui.contentCost}
            value={`${guide.snapshot.costIndex}${ui.contentOutOf100} · $${guide.snapshot.monthlyBudgetUsd}`}
          />
          <SnapshotItem
            icon={<Gauge className="size-4" />}
            label={ui.contentInternet}
            value={`${guide.snapshot.internetScore}${ui.contentOutOf100}`}
          />
          <SnapshotItem
            icon={<Shield className="size-4" />}
            label={ui.scoreSafety}
            value={`${current?.scores.safety ?? "—"}${ui.contentOutOf100}`}
          />
          <SnapshotItem
            icon={<Sun className="size-4" />}
            label={ui.contentBestSeason}
            value={localizeSeason(guide.snapshot.bestSeason, language)}
          />
          <SnapshotItem
            icon={<CalendarClock className="size-4" />}
            label={ui.contentTimezone}
            value={guide.snapshot.timezone}
          />
          <SnapshotItem
            icon={<MapPin className="size-4" />}
            label={ui.contentRecommendedStay}
            value={guide.snapshot.recommendedStay}
          />
        </div>
      )}

      {coordinates && (
        <ForecastStrip
          latitude={coordinates.latitude}
          longitude={coordinates.longitude}
          language={language}
        />
      )}

      <p className="mt-4 text-xs text-muted-foreground">
        {ui.dataUpdated}: {formatDate(getCityDataUpdatedAt(), language)}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className="rounded-md border border-border bg-card p-5 shadow-card">
          <h2 className="text-sm font-semibold">{ui.cityGuide}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {guide.topics.map((topic) => (
              <div
                key={topic.id}
                className="rounded-md border border-border bg-muted/30 p-3"
              >
                <p className="text-xs font-semibold">{topic.title}</p>
                <ul className="mt-2 space-y-1.5">
                  {topic.items.map((item, index) => (
                    <li
                      key={`${topic.id}-${index}`}
                      className="text-xs leading-relaxed text-muted-foreground"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-md border border-border bg-card p-4 shadow-card">
            <h2 className="text-xs font-semibold text-muted-foreground">
              {ui.cityVisa}
            </h2>
            <ul className="mt-3 space-y-2">
              {visaEntries.length === 0 ? (
                <li className="text-xs text-muted-foreground">
                  {ui.cityNotPublished}
                </li>
              ) : (
                visaEntries.map(([type, days]) => (
                  <li
                    key={type}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span>{visaTypeLabel(language, type)}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {days} {ui.days} · {ui.visaMaxDays}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </section>

          <section className="rounded-md border border-border bg-card p-4 shadow-card">
            <h2 className="text-xs font-semibold text-muted-foreground">
              {ui.cityRelated}
            </h2>
            <ul className="mt-3 space-y-2">
              {related.map((city) => (
                <li key={city.city}>
                  <Link
                    href={`/cities/${citySlug(city.city)}`}
                    className="group flex items-center justify-between gap-2 rounded-md px-1 py-1 text-xs hover:bg-muted"
                  >
                    <span className="min-w-0 truncate font-medium">
                      {localizeCityName(city.city, language)}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {city.scores.total}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <p className="mt-6 text-xs text-muted-foreground">{ui.cityDetailHint}</p>
    </div>
  );
}

function SnapshotItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 shrink-0 text-muted-foreground">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-medium">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {value}
        </p>
      </div>
    </div>
  );
}

function ForecastStrip({
  latitude,
  longitude,
  language,
}: {
  latitude: number;
  longitude: number;
  language: Language;
}) {
  const ui = messages(language);
  const [days, setDays] = useState<ForecastDay[]>([]);

  useEffect(() => {
    let cancelled = false;
    void fetchCityForecast(latitude, longitude).then((data) => {
      if (!cancelled) setDays(data);
    });
    return () => {
      cancelled = true;
    };
  }, [latitude, longitude]);

  if (days.length === 0) return null;

  return (
    <section className="mt-6 rounded-md border border-border bg-card p-4 shadow-card">
      <h2 className="text-sm font-semibold">{ui.forecastTitle}</h2>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {days.map((day) => {
          const label = weatherLabel(day.weatherCode, language);
          const weekday = new Intl.DateTimeFormat(
            language === "zh" ? "zh-CN" : language === "ja" ? "ja-JP" : "en-US",
            { weekday: "short" },
          ).format(new Date(`${day.date}T00:00:00Z`));
          return (
            <div
              key={day.date}
              className="min-w-16 rounded-md border border-border bg-muted/30 p-2.5 text-center"
            >
              <p className="text-[11px] font-medium text-muted-foreground">
                {weekday}
              </p>
              <p className="mt-1 truncate text-xs">{label ?? "—"}</p>
              <p className="mt-1 text-xs font-medium tabular-nums">
                {Math.round(day.temperatureMaxC)}° /{" "}
                {Math.round(day.temperatureMinC)}°
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
