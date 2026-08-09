"use client";

import {
  CalendarRange,
  Crown,
  Lock,
  TrendingUp,
} from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/i18n";
import type { Plan } from "@/lib/plan";
import {
  analyzeResidency,
  RESIDENCY_WINDOW_DAYS,
  type ResidencyAnalysis,
  type ResidencyRisk,
} from "@/lib/residency";
import { cn } from "@/lib/utils";
import type { Language, Stay } from "@/lib/types";

interface ResidencyTrackerCardProps {
  stays: Stay[];
  language: Language;
  today: string;
  plan: Plan;
  onUpgrade: () => void;
}

function riskLabel(
  ui: ReturnType<typeof messages>,
  risk: ResidencyRisk,
): string {
  if (risk === "risk") return ui.residencyStateRisk;
  if (risk === "watch") return ui.residencyStateWatch;
  return ui.residencyStateClear;
}

function riskTone(risk: ResidencyRisk): "positive" | "warning" | "critical" {
  if (risk === "risk") return "critical";
  if (risk === "watch") return "warning";
  return "positive";
}

function riskBadgeVariant(
  risk: ResidencyRisk,
): "active" | "warning" | "critical" {
  if (risk === "risk") return "critical";
  if (risk === "watch") return "warning";
  return "active";
}

function percentOfWindow(
  date: string,
  windowStart: string,
): number {
  const start = new Date(`${windowStart}T00:00:00.000Z`).getTime();
  const target = new Date(`${date}T00:00:00.000Z`).getTime();
  return Math.min(
    100,
    Math.max(0, ((target - start) / 86_400_000) * (100 / RESIDENCY_WINDOW_DAYS)),
  );
}

function StayTimeline({
  stays,
  windowStart,
  today,
  thresholdDays,
  risk,
  ui,
}: {
  stays: Stay[];
  windowStart: string;
  today: string;
  thresholdDays: number | null;
  risk: ResidencyRisk;
  ui: ReturnType<typeof messages>;
}) {
  const thresholdPercent = thresholdDays
    ? (thresholdDays / RESIDENCY_WINDOW_DAYS) * 100
    : null;

  return (
    <div className="mt-3">
      <div className="relative h-8 overflow-hidden rounded-md border border-border bg-muted/50">
        <div className="absolute inset-y-1 left-0 w-px bg-foreground/20" />
        <div className="absolute inset-y-1 right-0 w-px bg-foreground/20" />
        <div className="absolute inset-y-1 left-1/2 w-px bg-foreground/10" />
        {stays.map((stay) => {
          const left = percentOfWindow(stay.startDate, windowStart);
          const right = percentOfWindow(stay.endDate, windowStart);
          const width = Math.max(0.8, right - left);
          const current = stay.endDate >= today && stay.startDate <= today;
          return (
            <div
              key={stay.id}
              className={cn(
                "absolute inset-y-1 rounded-sm",
                current
                  ? "bg-emerald-500/70"
                  : stay.startDate > today
                    ? "bg-sky-500/60"
                    : "bg-teal-500/50",
              )}
              style={{ left: `${left}%`, width: `${width}%` }}
              title={`${stay.city}, ${stay.country}`}
            />
          );
        })}
        {thresholdPercent != null && (
          <div
            className={cn(
              "absolute inset-y-1 w-0.5",
              risk === "risk"
                ? "bg-red-500"
                : risk === "watch"
                  ? "bg-amber-500"
                  : "bg-emerald-700/70",
            )}
            style={{ left: `${thresholdPercent}%` }}
            title={`${ui.residencyThresholdMark}: ${thresholdDays}d`}
          />
        )}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="size-2 rounded-sm bg-emerald-500/70" />
          {ui.residencyTracked}
        </span>
        <span className="flex items-center gap-1">
          <span className="size-2 rounded-sm bg-sky-500/60" />
          {ui.residencyUpcoming}
        </span>
        {thresholdPercent != null && (
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-sm bg-red-500" />
            {ui.residencyThresholdMark}
          </span>
        )}
      </div>
    </div>
  );
}

function CountryRows({
  analysis,
  mode,
}: {
  analysis: ResidencyAnalysis;
  mode: "current" | "projected";
}) {
  return (
    <ul className="mt-3 space-y-2">
      {analysis.countries.map((country) => {
        const shownPercent =
          mode === "current"
            ? country.thresholdPercent
            : country.projectedThresholdPercent;
        const shownDays = mode === "current" ? country.currentDays : country.projectedDays;
        const risk: ResidencyRisk =
          shownPercent == null
            ? "clear"
            : shownPercent >= 90
              ? "risk"
              : shownPercent >= 70
                ? "watch"
                : "clear";
        return (
          <li key={country.countryCode}>
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-medium">
                {country.countryName}
              </span>
              <span className="flex items-center gap-2">
                <span className="text-xs tabular-nums text-muted-foreground">
                  {shownDays}
                  {country.upcomingDays > 0 && mode === "current" && (
                    <span className="text-sky-600"> +{country.upcomingDays}</span>
                  )}
                  {mode === "projected" && country.upcomingDays > 0 && (
                    <span className="text-sky-600"> /{country.upcomingDays}</span>
                  )}
                </span>
                <Badge variant={riskBadgeVariant(risk)}>
                  {shownPercent == null ? "–" : `${Math.round(shownPercent)}%`}
                </Badge>
              </span>
            </div>
            <Progress
              value={shownPercent ?? 0}
              tone={riskTone(risk)}
              className="mt-1 h-1.5"
            />
          </li>
        );
      })}
    </ul>
  );
}

export function ResidencyTrackerCard({
  stays,
  language,
  today,
  plan,
  onUpgrade,
}: ResidencyTrackerCardProps) {
  const ui = messages(language);
  const [mode, setMode] = useState<"current" | "projected">("current");
  const analysis = useMemo(() => analyzeResidency(stays, today), [stays, today]);

  const activeCountry =
    mode === "current"
      ? analysis.primaryCountry
      : analysis.projectedPrimaryCountry;
  const activeRisk =
    mode === "current" ? analysis.risk : analysis.projectedRisk;
  const activePercent =
    mode === "current"
      ? activeCountry?.thresholdPercent
      : activeCountry?.projectedThresholdPercent;
  const activeDays =
    mode === "current" ? activeCountry?.currentDays : activeCountry?.projectedDays;
  const windowStart = analysis.windowStart;

  return (
    <section className="rounded-md border border-border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarRange className="size-4 text-muted-foreground" />
          <p className="text-xs font-medium text-muted-foreground">
            {ui.residencyRadar}
          </p>
        </div>
        <div className="flex rounded-md border border-border bg-muted/50 p-0.5">
          <button
            type="button"
            onClick={() => setMode("current")}
            className={cn(
              "rounded-sm px-2 py-1 text-xs font-medium transition-colors",
              mode === "current"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {ui.residencyModeCurrent}
          </button>
          <button
            type="button"
            onClick={() => setMode("projected")}
            className={cn(
              "rounded-sm px-2 py-1 text-xs font-medium transition-colors",
              mode === "projected"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {ui.residencyModeProjected}
          </button>
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {ui.residencyRadarHint}
      </p>

      <StayTimeline
        stays={stays}
        windowStart={windowStart}
        today={today}
        thresholdDays={activeCountry?.thresholdDays ?? null}
        risk={activeRisk}
        ui={ui}
      />

      <div className="mt-3 rounded-md border border-border bg-muted/30 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">
              {ui.residencyTopCountry}
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold">
              {activeCountry
                ? activeCountry.countryName
                : ui.noStays}
            </p>
          </div>
          <Badge variant={riskBadgeVariant(activeRisk)}>
            {riskLabel(ui, activeRisk)}
          </Badge>
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {mode === "current" ? ui.residencyTracked : ui.residencyProjected}:{" "}
            <span className="font-medium tabular-nums text-foreground">
              {activeDays ?? 0}
            </span>{" "}
            {ui.days}
          </span>
          <span>
            {activeCountry?.thresholdDays ?? 183} {ui.days}
          </span>
        </div>
        <Progress
          value={activePercent ?? 0}
          tone={riskTone(activeRisk)}
          className="mt-1.5 h-2"
        />

        {plan === "pro" && activeCountry?.thresholdDate && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs">
            <span className="flex items-center gap-2 font-medium">
              <CalendarRange className="size-3.5 text-muted-foreground" />
              {ui.residencyThresholdDate}
            </span>
            <span className="tabular-nums">
              {formatDate(activeCountry.thresholdDate, language)}
            </span>
          </div>
        )}
      </div>

      {plan === "pro" ? (
        <>
          <p className="mt-3 text-xs font-medium text-muted-foreground">
            {ui.residencyBreakdown}
          </p>
          <CountryRows analysis={analysis} mode={mode} />
        </>
      ) : (
        <div className="mt-3 rounded-md border border-dashed border-border p-3">
          <div className="flex items-start gap-2">
            <Lock className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {ui.residencyProTeaser}
            </p>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
            {ui.residencyThresholdTeaser}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-2 w-full whitespace-normal leading-4"
            onClick={onUpgrade}
          >
            <Crown className="size-4" />
            {ui.residencyUpgradeCta}
          </Button>
        </div>
      )}

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
        <TrendingUp className="mt-0.5 size-3 shrink-0" />
        {ui.residencyDisclaimer}
      </p>
    </section>
  );
}
