"use client";

import { useRouter } from "next/navigation";
import {
  CalendarRange,
  Globe,
  Plus,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ToolShareButton } from "@/components/tool-share-button";
import { track } from "@/lib/analytics";
import { messages } from "@/lib/i18n";
import { savePendingStays } from "@/lib/tool-import";
import { addDaysToDate } from "@/lib/residency-dates";
import {
  schengenToolResult,
  type ToolStayInput,
} from "@/lib/tool-calculators";
import {
  MAX_TOOL_SHARE_STAYS,
  TOOL_SHARE_VERSION,
  type SharedToolStay,
  type ToolShareState,
} from "@/lib/tool-share";
import { todayInTimezone } from "@/lib/stay-utils";
import { cn } from "@/lib/utils";
import type { Language } from "@/lib/types";

interface SchengenCalculatorProps {
  language: Language;
  initialStays?: SharedToolStay[];
}

export function SchengenCalculator({
  language,
  initialStays,
}: SchengenCalculatorProps) {
  const router = useRouter();
  const ui = messages(language);
  const [today] = useState(() => todayInTimezone("UTC"));
  const [stays, setStays] = useState<ToolStayInput[]>(() =>
    initialStays && initialStays.length > 0
      ? initialStays.map((stay, index) => ({
          ...stay,
          id: `shared-stay-${index + 1}`,
        }))
      : [
          {
            id: "stay-1",
            startDate: addDaysToDate(today, -29),
            endDate: today,
          },
        ],
  );

  const result = useMemo(() => schengenToolResult(stays, today), [stays, today]);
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
    tool: "schengen",
    stays: plannedStays.map(({ startDate, endDate }) => ({
      startDate,
      endDate,
    })),
  };

  function updateStay(
    id: string,
    field: "startDate" | "endDate",
    value: string,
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
        city: "Schengen Area",
        country: "Schengen Area",
        countryCode: "EU",
        startDate: stay.startDate,
        endDate: stay.endDate,
        visaType: "tourist",
        visaDaysLeft: 30,
        budgetCurrency: "USD",
        budgetAmount: 0,
        notes: "Imported from Schengen 90/180 calculator",
      })),
    );
    track("tool_save_workbench", { tool: "schengen" });
    router.push("/");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="rounded-md border border-border bg-card p-5 shadow-card">
        <div className="flex items-center gap-2">
          <Globe className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">{ui.schengenTitle}</h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {ui.schengenRule}
        </p>

        <div className="mt-4 space-y-3">
          {stays.map((stay, index) => (
            <div
              key={stay.id}
              className="grid gap-3 rounded-md border border-border bg-muted/30 p-3 sm:grid-cols-[1fr_1fr_auto]"
            >
              <label className="grid gap-1">
                <span className="text-xs text-muted-foreground">
                  {index + 1} · {ui.toolStartDate}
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
                  {index + 1} · {ui.toolEndDate}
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
          <p className="text-xs text-muted-foreground">
            <CalendarRange className="mr-1 inline size-3.5" />
            {ui.toolWindow}: 180 {ui.days}
          </p>
        </div>
      </section>

      <section className="rounded-md border border-border bg-card p-5 shadow-card">
        <div className="flex items-center gap-2">
          <CalendarRange className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">{ui.toolResultTitle}</h2>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-md border border-border bg-muted/30 p-3">
            <p className="text-xs text-muted-foreground">{ui.toolDaysUsed}</p>
            <p
              className={cn(
                "mt-1 text-xl font-semibold tabular-nums",
                result.exceeds && "text-destructive",
              )}
            >
              {result.usedDays}
            </p>
          </div>
          <div className="rounded-md border border-border bg-muted/30 p-3">
            <p className="text-xs text-muted-foreground">
              {ui.toolDaysRemaining}
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-emerald-700">
              {result.remainingDays}
            </p>
          </div>
        </div>

        <Progress
          value={result.percent}
          tone={result.exceeds ? "critical" : result.percent >= 70 ? "warning" : "positive"}
          className="mt-4 h-2"
        />
        <div className="mt-2 flex items-center justify-between">
          <p className="text-xs tabular-nums text-muted-foreground">
            {Math.round(result.percent)}%
          </p>
          {result.exceeds && (
            <Badge variant="critical">{ui.residencyStateRisk}</Badge>
          )}
        </div>

        <Button
          className="mt-5 w-full"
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
