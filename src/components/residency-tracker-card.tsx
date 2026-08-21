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
import { ResidencyTimeline } from "@/components/residency-timeline";
import { RuleVerifiedHint } from "@/components/rule-verified-hint";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/i18n";
import type { Plan } from "@/lib/plan";
import {
  analyzeResidency,
  type ResidencyAnalysis,
  type ResidencyRisk,
} from "@/lib/residency";
import { taxRuleInfo } from "@/lib/rule-sources";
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

      <ResidencyTimeline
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

      {activeCountry && (
        <div className="mt-2">
          <RuleVerifiedHint
            info={taxRuleInfo(activeCountry.countryCode)}
            language={language}
            label={activeCountry.countryName}
          />
        </div>
      )}
    </section>
  );
}
