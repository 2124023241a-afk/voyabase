"use client";

import Link from "next/link";
import {
  CalendarDays,
  Check,
  Copy,
  Flag,
  ImageDown,
  MapPin,
  MoonStar,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { messages, type UiText } from "@/lib/i18n";
import { STORAGE_KEY } from "@/lib/data-store/local";
import { countryName, localizeCityName } from "@/lib/localize";
import { daysBetween } from "@/lib/stay-utils";
import type { Language, Stay } from "@/lib/types";

interface ShareYearReportProps {
  language: Language;
}

export function ShareYearReport({ language }: ShareYearReportProps) {
  const [activeLanguage, setActiveLanguage] =
    useState<Language>(language);
  const ui = messages(activeLanguage);
  const [stays, setStays] = useState<Stay[] | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const state = JSON.parse(raw) as {
            settings?: { language?: Language };
            stays?: Stay[];
          };
          const saved = state.settings?.language;
          if (saved === "en" || saved === "ja" || saved === "zh") {
            setActiveLanguage(saved);
          }
          setStays(state.stays ?? []);
        } else {
          setStays([]);
        }
      } catch {
        setStays([]);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [language]);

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
    const footprintSeen = new Set<string>();
    const route: { city: string; countryCode: string; nights: number; month: number }[] = [];
    let nights = 0;

    for (const stay of stays) {
      countries.add(stay.countryCode.toUpperCase());
      const footprintKey = `${stay.city.trim().toLowerCase()}::${stay.countryCode.toUpperCase()}`;
      if (!footprintSeen.has(footprintKey)) {
        footprintSeen.add(footprintKey);
        footprints.push({
          city: stay.city,
          countryCode: stay.countryCode.toUpperCase(),
        });
      }
      const start = stay.startDate < yearStart ? yearStart : stay.startDate;
      const end = stay.endDate > today ? today : stay.endDate;
      if (start > end) continue;
      const stayNights = daysBetween(start, end) + 1;
      nights += stayNights;
      const key = footprintKey;
      const existing = cities.get(key) ?? {
        city: stay.city,
        countryCode: stay.countryCode.toUpperCase(),
        nights: 0,
      };
      existing.nights += stayNights;
      cities.set(key, existing);

      const routeStart = stay.startDate < yearStart ? yearStart : stay.startDate;
      const routeEnd = stay.endDate > yearEnd ? yearEnd : stay.endDate;
      if (routeStart <= routeEnd) {
        route.push({
          city: stay.city,
          countryCode: stay.countryCode.toUpperCase(),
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

  function monthLabel(month: number): string {
    if (activeLanguage === "en") {
      return new Intl.DateTimeFormat("en", { month: "short" }).format(
        new Date(Date.UTC(2026, month - 1, 1)),
      );
    }
    return `${month}${ui.shareMonth}`;
  }

  async function handleCopy() {
    if (!stays || !report) return;
    const lines = [
      `${ui.shareReportTitle} ${report.year}`,
      `${ui.travelCountries}: ${report.countries} · ${ui.travelNights}: ${report.nights} · ${ui.travelCities}: ${report.cities}`,
      ...report.topCities.map(
        (item) =>
          `- ${localizeCityName(item.city, activeLanguage)}, ${countryName(
            item.countryCode,
            activeLanguage,
          )} (${item.nights} ${ui.nights})`,
      ),
    ];
    await navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  function handleDownloadImage() {
    if (!report || !stays || stays.length === 0) return;
    const dataUrl = drawShareCard(report, ui, activeLanguage);
    if (!dataUrl) return;
    const anchor = document.createElement("a");
    anchor.href = dataUrl;
    anchor.download = `voyabase-${report.year}.png`;
    anchor.click();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="rounded-md border border-border bg-card shadow-card">
        <div className="border-b border-border px-6 py-5">
          <div className="flex items-center gap-2">
            <CalendarDays className="size-4 text-muted-foreground" />
            <p className="text-xs font-medium text-muted-foreground">
              {ui.shareYearLabel} {report?.year ?? new Date().getUTCFullYear()}
            </p>
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">
            {ui.shareReportTitle}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {ui.shareReportSubtitle}
          </p>
        </div>

        {report && stays && stays.length > 0 ? (
          <div className="p-6">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-md border border-border bg-muted/30 p-4">
                <Flag className="size-4 text-muted-foreground" />
                <p className="mt-2 text-2xl font-semibold tabular-nums">
                  {report.countries}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {ui.travelCountries}
                </p>
              </div>
              <div className="rounded-md border border-border bg-muted/30 p-4">
                <MoonStar className="size-4 text-muted-foreground" />
                <p className="mt-2 text-2xl font-semibold tabular-nums">
                  {report.nights}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {ui.travelNights}
                </p>
              </div>
              <div className="rounded-md border border-border bg-muted/30 p-4">
                <MapPin className="size-4 text-muted-foreground" />
                <p className="mt-2 text-2xl font-semibold tabular-nums">
                  {report.cities}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {ui.travelCities}
                </p>
              </div>
            </div>

            {report.topCities.length > 0 && (
              <div className="mt-6">
                <p className="text-xs font-medium text-muted-foreground">
                  {ui.travelTopDestinations}
                </p>
                <ul className="mt-3 divide-y divide-border rounded-md border border-border">
                  {report.topCities.map((item, index) => (
                    <li
                      key={`${item.city}::${item.countryCode}`}
                      className="flex items-center gap-3 px-4 py-3"
                    >
                      <span className="flex size-7 items-center justify-center rounded-md bg-foreground text-xs font-semibold text-background">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {localizeCityName(item.city, activeLanguage)},{" "}
                        {countryName(item.countryCode, activeLanguage)}
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {item.nights} {ui.nights}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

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
                      <span className="w-14 shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                        {monthLabel(stop.month)}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {localizeCityName(stop.city, activeLanguage)},{" "}
                        {countryName(stop.countryCode, activeLanguage)}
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
                      className="rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium"
                    >
                      {localizeCityName(place.city, activeLanguage)},{" "}
                      {countryName(place.countryCode, activeLanguage)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadImage}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                <ImageDown className="size-4" />
                {ui.shareDownloadImage}
              </button>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                {copied ? (
                  <Check className="size-4 text-emerald-600" />
                ) : (
                  <Copy className="size-4" />
                )}
                {copied ? ui.digestCopied : ui.copyDigest}
              </button>
              <Link
                href="/"
                className="inline-flex h-9 items-center gap-2 rounded-md bg-foreground px-4 text-sm font-medium text-background transition-transform active:scale-[0.98]"
              >
                {ui.shareOpenWorkbench}
              </Link>
              <Link
                href="/traveler"
                className="inline-flex h-9 items-center rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                {ui.travelerOpen}
              </Link>
            </div>
          </div>
        ) : (
          <div className="px-6 py-12 text-center">
            <MapPin className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">
              {ui.shareNoData}
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex h-9 items-center rounded-md bg-foreground px-4 text-sm font-medium text-background"
            >
              {ui.shareOpenWorkbench}
            </Link>
          </div>
        )}
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        {ui.shareDataHint}
      </p>
    </div>
  );
}

interface ShareCardReport {
  year: number;
  countries: number;
  nights: number;
  cities: number;
  topCities: { city: string; countryCode: string; nights: number }[];
}

function drawShareCard(
  report: ShareCardReport,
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
  ctx.font = "bold 54px sans-serif";
  ctx.fillText(`${ui.shareReportTitle} ${report.year}`, 72, 100);
  ctx.font = "24px sans-serif";
  ctx.fillStyle = "#d1fae5";
  ctx.fillText(ui.shareReportSubtitle, 72, 146);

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
  ctx.fillText(ui.travelTopDestinations, 72, 380);

  ctx.font = "24px sans-serif";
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
  ctx.fillText("Voyabase", 72, 748);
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
