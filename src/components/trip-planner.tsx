"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarCheck, ShieldCheck, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNomadData } from "@/hooks/use-nomad-data";
import { formatDate } from "@/lib/format";
import { messages, visaTypeLabel } from "@/lib/i18n";
import { countryName } from "@/lib/localize";
import { addDaysToDate } from "@/lib/residency-dates";
import {
  planTrip,
  type PlannerCheck,
  type PlannerResult,
} from "@/lib/planner";
import type { VisaType } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface PlannerCountry {
  countryCode: string;
  countryName: string;
  rules: Array<{ visaType: VisaType; maxDays: number }>;
  byNationality?: Partial<
    Record<string, Array<{ visaType: VisaType; maxDays: number }>>
  >;
}

function levelBadge(
  level: PlannerCheck["level"],
  ui: ReturnType<typeof messages>,
): { variant: "active" | "warning" | "critical"; label: string } {
  if (level === "breach") {
    return { variant: "critical", label: ui.residencyStateRisk };
  }
  if (level === "watch") {
    return { variant: "warning", label: ui.residencyStateWatch };
  }
  return { variant: "active", label: ui.residencyStateClear };
}

export function TripPlanner({ countries }: { countries: PlannerCountry[] }) {
  const { state, language, ui, today } = useNomadData();
  const [countryCode, setCountryCode] = useState("ES");
  const [visaType, setVisaType] = useState<VisaType>("visa-free");
  const [startDate, setStartDate] = useState(() =>
    addDaysToDate(today || new Date().toISOString().slice(0, 10), 14),
  );
  const [endDate, setEndDate] = useState(() =>
    addDaysToDate(today || new Date().toISOString().slice(0, 10), 28),
  );
  const [result, setResult] = useState<PlannerResult | null>(null);

  const nationality = state?.settings.nationality;

  const availableRules = useMemo(() => {
    const country = countries.find((item) => item.countryCode === countryCode);
    if (!country) return [];
    const override =
      nationality && nationality !== "other"
        ? country.byNationality?.[nationality]
        : undefined;
    return override && override.length > 0 ? override : country.rules;
  }, [countries, countryCode, nationality]);

  function check() {
    if (!state || !startDate || !endDate || startDate > endDate) return;
    const allowed = availableRules.some((rule) => rule.visaType === visaType);
    setResult(
      planTrip({
        existingStays: state.stays,
        draft: {
          countryCode,
          startDate,
          endDate,
          visaType: allowed ? visaType : (availableRules[0]?.visaType ?? "tourist"),
        },
        nationality,
        today: today || startDate,
      }),
    );
  }

  const checkTitles: Record<PlannerCheck["kind"], string> = {
    schengen: ui.plannerSchengenTitle,
    visa: ui.plannerVisaTitle,
    residency: ui.plannerResidencyTitle,
  };

  return (
    <div>
      <section className="rounded-md border border-border bg-card p-5 shadow-card">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {ui.toolCountry}
            </span>
            <Select
              value={countryCode}
              onValueChange={(value) => {
                setCountryCode(value);
                setResult(null);
              }}
            >
              <SelectTrigger aria-label={ui.toolCountry}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {countries.map((country) => (
                  <SelectItem key={country.countryCode} value={country.countryCode}>
                    {countryName(country.countryCode, language)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {ui.visa}
            </span>
            <Select
              value={visaType}
              onValueChange={(value) => {
                setVisaType(value as VisaType);
                setResult(null);
              }}
            >
              <SelectTrigger aria-label={ui.visa}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(availableRules.length > 0
                  ? availableRules
                  : [{ visaType: "tourist" as VisaType, maxDays: 0 }]
                ).map((rule) => (
                  <SelectItem key={rule.visaType} value={rule.visaType}>
                    {visaTypeLabel(language, rule.visaType)} · {rule.maxDays}{" "}
                    {ui.days}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {ui.toolStartDate}
            </span>
            <Input
              type="date"
              value={startDate}
              onChange={(event) => {
                setStartDate(event.target.value);
                setResult(null);
              }}
            />
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {ui.toolEndDate}
            </span>
            <Input
              type="date"
              value={endDate}
              onChange={(event) => {
                setEndDate(event.target.value);
                setResult(null);
              }}
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">{ui.plannerNote}</p>
          <Button onClick={check} disabled={startDate > endDate}>
            <CalendarCheck className="size-4" />
            {ui.plannerCheck}
          </Button>
        </div>
      </section>

      {result && (
        <section className="mt-6 space-y-4">
          <div className="rounded-md border border-border bg-card p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-muted-foreground" />
                <p className="text-sm font-semibold">
                  {ui.plannerSchengenTitle}
                </p>
              </div>
              <span className="text-xs tabular-nums text-muted-foreground">
                {result.schengen.usedDays} / {result.schengen.limit} {ui.days}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {ui.plannerSchengenHint}
            </p>
            <p className="mt-2 text-sm font-medium">
              {ui.toolDaysRemaining}:{" "}
              <span className="tabular-nums">
                {result.schengen.remainingDays} {ui.days}
              </span>
            </p>
          </div>

          {result.checks.map((check) => {
            const badge = levelBadge(check.level, ui);
            const target =
              check.countryCode && check.kind !== "schengen"
                ? countryName(check.countryCode, language)
                : ui.plannerSchengenTitle;
            return (
              <div
                key={`${check.kind}-${check.countryCode ?? "eu"}`}
                className={cn(
                  "rounded-md border bg-card p-4 shadow-card",
                  check.level === "breach"
                    ? "border-destructive/40"
                    : check.level === "watch"
                      ? "border-amber-300"
                      : "border-border",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {check.level === "clear" ? (
                      <ShieldCheck className="size-4 text-emerald-700" />
                    ) : (
                      <TriangleAlert className="size-4 text-amber-600" />
                    )}
                    <p className="text-sm font-semibold">
                      {checkTitles[check.kind]}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      · {target}
                    </span>
                  </div>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </div>
                <p className="mt-2 text-xs tabular-nums text-muted-foreground">
                  {check.days} / {check.limit} {ui.days}
                  {check.breachDate && check.level !== "clear" && (
                    <span className="ml-2">
                      · {ui.plannerBreachDate}:{" "}
                      {formatDate(check.breachDate, language)}
                    </span>
                  )}
                </p>
              </div>
            );
          })}
        </section>
      )}

      <p className="mt-6 text-xs text-muted-foreground">
        <Link
          href="/calendar"
          className="font-medium text-primary underline-offset-2 hover:underline"
        >
          {ui.complianceCalendarTitle}
        </Link>
      </p>
    </div>
  );
}