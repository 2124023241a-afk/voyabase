"use client";

import {
  AtSign,
  CalendarDays,
  Flag,
  ImageDown,
  MapPin,
  MoonStar,
} from "lucide-react";
import { useMemo, useState } from "react";

import { messages, type UiText } from "@/lib/i18n";
import { countryName, localizeCityName } from "@/lib/localize";
import { daysBetween } from "@/lib/stay-utils";
import type { Language, Stay } from "@/lib/types";

const PROFILE_KEY = "nomad-os:profile:v1";

export function TravelerProfile() {
  const [language] = useState<Language>(() => {
    if (typeof window === "undefined") return "en";
    try {
      const raw = window.localStorage.getItem("nomad-os:state:v3");
      if (!raw) return "en";
      const state = JSON.parse(raw) as {
        settings?: { language?: Language };
      };
      const saved = state.settings?.language;
      return saved === "en" || saved === "ja" || saved === "zh" ? saved : "en";
    } catch {
      return "en";
    }
  });
  const [stays] = useState<Stay[] | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem("nomad-os:state:v3");
      if (!raw) return [];
      const state = JSON.parse(raw) as { stays?: Stay[] };
      return state.stays ?? [];
    } catch {
      return [];
    }
  });
  const [name, setName] = useState(() => {
    if (typeof window === "undefined") return "";
    return window.localStorage.getItem(PROFILE_KEY) ?? "";
  });
  const ui = messages(language);

  const report = useMemo(() => {
    if (!stays) return null;
    const year = new Date().getUTCFullYear();
    const yearStart = `${year}-01-01`;
    const yearEnd = `${year}-12-31`;
    const today = new Date().toISOString().slice(0, 10);
    const countries = new Set<string>();
    const cities = new Map<
      string,
      { city: string; countryCode: string; nights: number }
    >();
    const footprints: { city: string; countryCode: string }[] = [];
    const seen = new Set<string>();
    const route: {
      city: string;
      countryCode: string;
      nights: number;
      month: number;
    }[] = [];
    let nights = 0;

    for (const stay of stays) {
      const code = stay.countryCode.toUpperCase();
      countries.add(code);
      const key = `${stay.city.trim().toLowerCase()}::${code}`;
      if (!seen.has(key)) {
        seen.add(key);
        footprints.push({ city: stay.city, countryCode: code });
      }
      const start = stay.startDate < yearStart ? yearStart : stay.startDate;
      const end = stay.endDate > today ? today : stay.endDate;
      if (start > end) continue;
      const stayNights = daysBetween(start, end) + 1;
      nights += stayNights;
      const existing = cities.get(key) ?? {
        city: stay.city,
        countryCode: code,
        nights: 0,
      };
      existing.nights += stayNights;
      cities.set(key, existing);

      const routeStart =
        stay.startDate < yearStart ? yearStart : stay.startDate;
      const routeEnd = stay.endDate > yearEnd ? yearEnd : stay.endDate;
      if (routeStart <= routeEnd) {
        route.push({
          city: stay.city,
          countryCode: code,
          nights: daysBetween(routeStart, routeEnd) + 1,
          month: Number(routeStart.slice(5, 7)),
        });
      }
    }

    return {
      year,
      countries: countries.size,
      nights,
      cities: cities.size,
      topCities: Array.from(cities.values())
        .sort((a, b) => b.nights - a.nights)
        .slice(0, 5),
      footprints,
      route: route.sort((a, b) => a.month - b.month),
    };
  }, [stays]);

  function handleNameChange(value: string) {
    setName(value);
    window.localStorage.setItem(PROFILE_KEY, value);
  }

  function handleDownloadImage() {
    if (!report || !stays || stays.length === 0) return;
    const dataUrl = drawProfileCard(report, name, ui, language);
    if (!dataUrl) return;
    const anchor = document.createElement("a");
    anchor.href = dataUrl;
    anchor.download = `nomad-os-traveler-${report.year}.png`;
    anchor.click();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            {ui.travelerTitle}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            <AtSign className="mr-1 inline size-6" />
            {name.trim() || ui.travelerNamePlaceholder}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {ui.travelerHint}
          </p>
        </div>
      </div>

      <label className="mt-6 grid max-w-xs gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          {ui.travelerTitle}
        </span>
        <input
          value={name}
          onChange={(event) => handleNameChange(event.target.value)}
          placeholder={ui.travelerNamePlaceholder}
          className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={ui.travelerNamePlaceholder}
        />
      </label>

      {report && stays && stays.length > 0 ? (
        <div className="mt-6 rounded-md border border-border bg-card p-6 shadow-card">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat
              icon={<Flag className="size-4" />}
              value={report.countries}
              label={ui.travelCountries}
            />
            <Stat
              icon={<MoonStar className="size-4" />}
              value={report.nights}
              label={ui.travelNights}
            />
            <Stat
              icon={<MapPin className="size-4" />}
              value={report.cities}
              label={ui.travelCities}
            />
          </div>

          {report.route.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-medium text-muted-foreground">
                {ui.shareRoute}
              </p>
              <ol className="mt-3 space-y-2">
                {report.route.map((stop) => (
                  <li
                    key={`${stop.city}::${stop.countryCode}::${stop.month}`}
                    className="flex items-center gap-3 rounded-md border border-border bg-muted/30 px-3 py-2"
                  >
                    <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {localizeCityName(stop.city, language)},{" "}
                      {countryName(stop.countryCode, language)}
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {stop.nights} {ui.nights}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {report.footprints.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-medium text-muted-foreground">
                {ui.shareFootprints}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {report.footprints.map((place) => (
                  <span
                    key={`${place.city}::${place.countryCode}`}
                    className="rounded-md border border-border bg-muted/30 px-2.5 py-1 text-xs font-medium"
                  >
                    {localizeCityName(place.city, language)},{" "}
                    {countryName(place.countryCode, language)}
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleDownloadImage}
            className="mt-6 inline-flex h-9 items-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <ImageDown className="size-4" />
            {ui.shareDownloadImage}
          </button>
        </div>
      ) : (
        <p className="mt-6 text-sm text-muted-foreground">
          {ui.shareNoData}
        </p>
      )}
    </div>
  );
}

function Stat({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
}) {
  return (
    <div className="rounded-md border border-border bg-muted/30 p-4">
      <span className="text-muted-foreground">{icon}</span>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function drawProfileCard(
  report: {
    year: number;
    countries: number;
    nights: number;
    cities: number;
    topCities: { city: string; countryCode: string; nights: number }[];
  },
  name: string,
  ui: UiText,
  language: Language,
): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 800;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const gradient = ctx.createLinearGradient(0, 0, 0, 800);
  gradient.addColorStop(0, "#0f766e");
  gradient.addColorStop(1, "#134e4a");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1200, 800);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 48px sans-serif";
  ctx.fillText(`@${name.trim() || ui.travelerNamePlaceholder}`, 72, 100);
  ctx.font = "24px sans-serif";
  ctx.fillStyle = "#d1fae5";
  ctx.fillText(`${ui.travelerTitle} · ${report.year}`, 72, 146);

  const stats = [
    { label: ui.travelCountries, value: report.countries },
    { label: ui.travelNights, value: report.nights },
    { label: ui.travelCities, value: report.cities },
  ];
  stats.forEach((stat, index) => {
    const x = 72 + index * 370;
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    roundRect(ctx, x, 184, 330, 130, 16);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 44px sans-serif";
    ctx.fillText(String(stat.value), x + 24, 252);
    ctx.font = "20px sans-serif";
    ctx.fillStyle = "#d1fae5";
    ctx.fillText(stat.label, x + 24, 288);
  });

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 30px sans-serif";
  ctx.fillText(ui.shareFootprints, 72, 380);
  ctx.font = "24px sans-serif";
  ctx.fillStyle = "#e7f5f0";
  report.topCities.forEach((item, index) => {
    if (index >= 5) return;
    const y = 430 + index * 54;
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    roundRect(ctx, 72, y - 30, 1056, 42, 10);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(
      `${index + 1}. ${localizeCityName(item.city, language)}, ${countryName(
        item.countryCode,
        language,
      )}`,
      92,
      y,
    );
    ctx.fillStyle = "#d1fae5";
    ctx.fillText(`${item.nights} ${ui.nights}`, 980, y);
  });

  ctx.fillStyle = "#99f6e4";
  ctx.font = "20px sans-serif";
  ctx.fillText("Nomad OS", 72, 748);
  return canvas.toDataURL("image/png");
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
