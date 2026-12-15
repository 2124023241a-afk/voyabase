"use client";

import { useRouter } from "next/navigation";
import {
  CalendarClock,
  CalendarRange,
  CheckCircle2,
  Landmark,
  Plane,
  Plus,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ToolShareButton } from "@/components/tool-share-button";
import { track } from "@/lib/analytics";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/i18n";
import { savePendingStays } from "@/lib/tool-import";
import { todayInTimezone } from "@/lib/stay-utils";
import {
  feieToolResult,
  type FeieStayInput,
} from "@/lib/tool-calculators";
import {
  MAX_TOOL_SHARE_STAYS,
  TOOL_SHARE_VERSION,
  type SharedFeieStay,
  type ToolShareState,
} from "@/lib/tool-share";
import { FEIE_MIN_DAYS } from "@/lib/travel-days";
import type { Language } from "@/lib/types";
import { cn } from "@/lib/utils";

interface FeieCalculatorProps {
  language: Language;
  initialStays?: SharedFeieStay[];
}

export function FeieCalculator({
  language,
  initialStays,
}: FeieCalculatorProps) {
  const router = useRouter();
  const ui = messages(language);
  const [today] = useState(() => todayInTimezone("UTC"));
  const [stays, setStays] = useState<FeieStayInput[]>(() =>
    initialStays && initialStays.length > 0
      ? initialStays.map((stay, index) => ({
          ...stay,
          id: `shared-stay-${index + 1}`,
        }))
      : [
          {
            id: "stay-1",
            startDate: "2026-01-01",
            endDate: "2026-06-30",
            inUS: false,
          },
        ],
  );

  const result = useMemo(
    () => feieToolResult(stays, today),
    [stays, today],
  );
  const plannedStays = useMemo(
    () =>
      stays.filter(
        (stay) =>
          stay.startDate && stay.endDate && stay.endDate >= stay.startDate,
      ),
    [stays],
  );
  const shareState: ToolShareState = {
    version: TOOL_SHARE_VERSION,
    tool: "feie",
    stays: plannedStays.map(({ startDate, endDate, inUS }) => ({
      startDate,
      endDate,
      inUS,
    })),
  };

  function updateStay(
    id: string,
    field: "startDate" | "endDate" | "inUS",
    value: string | boolean,
  ) {
    setStays((current) =>
      current.map((stay) =>
        stay.id === id ? { ...stay, [field]: value } : stay,
      ),
    );
  }

  function addStay() {
    setStays((current) => [
      ...current,
      {
        id: `stay-${current.length + 1}-${Date.now()}`,
        startDate: "",
        endDate: "",
        inUS: false,
      },
    ]);
  }

  function removeStay(id: string) {
    setStays((current) => current.filter((stay) => stay.id !== id));
  }

  function saveToWorkbench() {
    if (plannedStays.length === 0) return;
    savePendingStays(
      plannedStays.map((stay) => ({
        city: stay.inUS ? "United States" : "Outside US",
        country: stay.inUS ? "United States" : "Outside US",
        countryCode: stay.inUS ? "US" : "ZZ",
        startDate: stay.startDate,
        endDate: stay.endDate,
        visaType: "tourist",
        visaDaysLeft: 30,
        budgetCurrency: "USD",
        budgetAmount: 0,
        notes: "Imported from FEIE calculator",
      })),
    );
    track("tool_save_workbench", { tool: "feie" });
    router.push("/");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="rounded-md border border-border bg-card p-5 shadow-card">
        <div className="flex items-center gap-2">
          <Plane className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">{ui.feieToolTitle}</h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {ui.feieToolRule}
        </p>

        <div className="mt-4 space-y-3">
          {stays.map((stay, index) => (
            <div
              key={stay.id}
              className="grid gap-3 rounded-md border border-border bg-muted/30 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
            >
              <label className="grid gap-1">
                <span className="text-xs text-muted-foreground">
                  {index + 1} - {ui.toolStartDate}
                </span>
                <input
                  type="date"
                  value={stay.startDate}
                  onChange={(event) =>
                    updateStay(stay.id, "startDate", event.target.value)
                  }
                  className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <label className="grid gap-1">
                <span className="text-xs text-muted-foreground">
                  {index + 1} - {ui.toolEndDate}
                </span>
                <input
                  type="date"
                  value={stay.endDate}
                  onChange={(event) =>
                    updateStay(stay.id, "endDate", event.target.value)
                  }
                  className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <label className="grid gap-1">
                <span className="text-xs text-muted-foreground">
                  {ui.feieLocationType}
                </span>
                <select
                  value={stay.inUS ? "us" : "abroad"}
                  onChange={(event) =>
                    updateStay(
                      stay.id,
                      "inUS",
                      event.target.value === "us",
                    )
                  }
                  className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={ui.feieLocationType}
                >
                  <option value="abroad">{ui.feieAbroadOption}</option>
                  <option value="us">{ui.feieUsOption}</option>
                </select>
              </label>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => removeStay(stay.id)}
                aria-label={ui.deleteStay}
                className="self-end text-destructive hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Button variant="outline" size="sm" onClick={addStay}>
            <Plus className="size-4" />
            {ui.toolAddStay}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setStays([])}>
            {ui.toolReset}
          </Button>
        </div>
      </section>

      <section className="rounded-md border border-border bg-card p-5 shadow-card">
        <div className="flex items-center gap-2">
          <Landmark className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">{ui.toolResultTitle}</h2>
        </div>

        {stays.length > 0 ? (
          <>
            <div className="mt-4 flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">
                  {ui.feieBestWindow}
                </p>
                <p className="mt-1 text-3xl font-semibold tabular-nums">
                  {result.bestDays}
                  <span className="text-sm font-normal text-muted-foreground">
                    {" / "}
                    {FEIE_MIN_DAYS} {ui.days}
                  </span>
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {ui.feieTarget}
                </p>
              </div>
              {result.qualified ? (
                <Badge variant="active">
                  <CheckCircle2 className="mr-1 size-3" />
                  {ui.feieCompleted}
                </Badge>
              ) : (
                <Badge variant="warning">
                  {result.daysRemaining} {ui.days}
                </Badge>
              )}
            </div>

            <Progress
              value={result.progressPercent}
              tone={
                result.qualified
                  ? "positive"
                  : result.progressPercent >= 80
                    ? "warning"
                    : "auto"
              }
              className="mt-4 h-2"
            />
            <div className="mt-2 flex items-center justify-between">
              <p className="text-xs tabular-nums text-muted-foreground">
                {Math.round(result.progressPercent)}%
              </p>
              <p className="text-xs text-muted-foreground">
                {ui.feieDaysNeeded}:{" "}
                <span className="font-medium tabular-nums text-foreground">
                  {result.daysRemaining}
                </span>{" "}
                {ui.days}
              </p>
            </div>

            <div className="mt-4 grid gap-2">
              <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs">
                <span className="flex items-center gap-2 font-medium">
                  <CalendarRange className="size-3.5 text-muted-foreground" />
                  {ui.feieCurrentWindow}
                </span>
                <span className="tabular-nums">
                  {result.currentWindowDays} {ui.days}
                </span>
              </div>
              {result.projectedCompletionDate && (
                <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs">
                  <span className="flex items-center gap-2 font-medium">
                    <CalendarClock className="size-3.5 text-muted-foreground" />
                    {ui.feieProjectedDate}
                  </span>
                  <span className="tabular-nums">
                    {formatDate(result.projectedCompletionDate, language)}
                  </span>
                </div>
              )}
              {result.bestWindowStart && result.bestWindowEnd && (
                <p
                  className={cn(
                    "text-[11px] leading-relaxed text-muted-foreground",
                    result.qualified && "text-emerald-700",
                  )}
                >
                  {formatDate(result.bestWindowStart, language)} to{" "}
                  {formatDate(result.bestWindowEnd, language)}
                </p>
              )}
            </div>
          </>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            {ui.toolNoStays}
          </p>
        )}

        <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
          {ui.feieDisclaimer}
        </p>

        <Button
          className="mt-4 w-full"
          onClick={saveToWorkbench}
        >
          {ui.toolSaveToWorkbench}
        </Button>

        <ToolShareButton
          language={language}
          state={shareState}
          disabled={
            plannedStays.length === 0 ||
            plannedStays.length > MAX_TOOL_SHARE_STAYS
          }
        />
      </section>
    </div>
  );
}
