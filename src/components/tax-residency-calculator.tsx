"use client";

import { useRouter } from "next/navigation";
import {
  CalendarRange,
  Crown,
  Landmark,
  Lock,
  Mail,
  Plus,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ResidencyTimeline } from "@/components/residency-timeline";
import { ToolShareButton } from "@/components/tool-share-button";
import { track } from "@/lib/analytics";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/i18n";
import { countryName } from "@/lib/localize";
import { readPlan, type Plan } from "@/lib/plan";
import { addDaysToDate } from "@/lib/residency-dates";
import { savePendingStays } from "@/lib/tool-import";
import {
  TAX_RESIDENCY_COUNTRIES,
  taxResidencyToolResult,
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

interface TaxResidencyCalculatorProps {
  language: Language;
  initialCountryCode?: string;
  initialStays?: SharedToolStay[];
}

function riskLabel(
  ui: ReturnType<typeof messages>,
  risk: "clear" | "watch" | "risk",
): string {
  if (risk === "risk") return ui.residencyStateRisk;
  if (risk === "watch") return ui.residencyStateWatch;
  return ui.residencyStateClear;
}

export function TaxResidencyCalculator({
  language,
  initialCountryCode,
  initialStays,
}: TaxResidencyCalculatorProps) {
  const router = useRouter();
  const ui = messages(language);
  const [plan] = useState<Plan>(() => readPlan());
  const [today] = useState(() => todayInTimezone("UTC"));
  const [countryCode, setCountryCode] = useState(
    initialCountryCode ?? "TH",
  );
  const [stays, setStays] = useState<ToolStayInput[]>(() =>
    initialStays && initialStays.length > 0
      ? initialStays.map((stay, index) => ({
          ...stay,
          id: `shared-stay-${index + 1}`,
        }))
      : [
          { id: "stay-1", startDate: "2026-01-01", endDate: "2026-02-01" },
        ],
  );
  const [reminderEmail, setReminderEmail] = useState("");
  const [reminderStatus, setReminderStatus] = useState<
    "idle" | "submitting" | "done" | "error"
  >("idle");
  const [reminderError, setReminderError] = useState("");

  const result = useMemo(
    () => taxResidencyToolResult(countryCode, stays, today),
    [countryCode, stays, today],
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
    tool: "tax-residency",
    countryCode,
    stays: plannedStays.map(({ startDate, endDate }) => ({
      startDate,
      endDate,
    })),
  };
  const windowStart = useMemo(() => addDaysToDate(today, -364), [today]);
  const reminderTargetDate = useMemo(
    () => addDaysToDate(today, Math.max(1, result?.remainingDays ?? 183)),
    [result?.remainingDays, today],
  );

  async function submitReminder() {
    if (!result) return;
    const email = reminderEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setReminderError(ui.reminderInvalidEmail);
      setReminderStatus("error");
      return;
    }
    setReminderStatus("submitting");
    const response = await fetch("/api/reminder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        countryCode,
        targetDate: reminderTargetDate,
      }),
    }).catch(() => null);
    if (response?.ok) {
      setReminderStatus("done");
      track("reminder_signup", { tool: "tax-residency", country: countryCode });
    } else {
      setReminderError(ui.reminderError);
      setReminderStatus("error");
    }
  }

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
    const country = countryName(countryCode, "en");
    savePendingStays(
      plannedStays.map((stay) => ({
        city: country,
        country,
        countryCode,
        startDate: stay.startDate,
        endDate: stay.endDate,
        visaType: "tourist",
        visaDaysLeft: 30,
        budgetCurrency: "USD",
        budgetAmount: 0,
        notes: "Imported from tax residency calculator",
      })),
    );
    track("tool_save_workbench", { tool: "tax-residency" });
    router.push("/");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="rounded-md border border-border bg-card p-5 shadow-card">
        <div className="flex items-center gap-2">
          <Landmark className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">{ui.residencyTitle}</h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {ui.residencyRule}
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {ui.toolCountry}
            </span>
            <select
              value={countryCode}
              onChange={(event) => setCountryCode(event.target.value)}
              className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={ui.toolCountry}
            >
              {TAX_RESIDENCY_COUNTRIES.map((country) => (
                <option key={country.code} value={country.code}>
                  {countryName(country.code, language)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <Button variant="outline" size="sm" onClick={addStay}>
              <Plus className="size-4" />
              {ui.toolAddStay}
            </Button>
          </div>
        </div>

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
          <p className="text-xs text-muted-foreground">
            <CalendarRange className="mr-1 inline size-3.5" />
            {ui.toolWindow}: {ui.residencyModeCurrent} 365 {ui.days}
          </p>
          <Button variant="outline" size="sm" onClick={() => setStays([])}>
            {ui.toolReset}
          </Button>
        </div>
      </section>

      <section className="rounded-md border border-border bg-card p-5 shadow-card">
        <div className="flex items-center gap-2">
          <CalendarRange className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">{ui.toolResultTitle}</h2>
        </div>

        {result ? (
          <>
            <div className="mt-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold">
                  {countryName(result.countryCode, language)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {ui.toolThreshold}: {result.thresholdDays} {ui.days}
                </p>
              </div>
              <Badge
                variant={
                  result.risk === "risk"
                    ? "critical"
                    : result.risk === "watch"
                      ? "warning"
                      : "active"
                }
              >
                {riskLabel(ui, result.risk)}
              </Badge>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">
                  {ui.toolDaysUsed}
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {result.currentDays}
                </p>
              </div>
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">
                  {ui.toolDaysRemaining}
                </p>
                <p
                  className={cn(
                    "mt-1 text-xl font-semibold tabular-nums",
                    result.remainingDays === 0
                      ? "text-destructive"
                      : "text-emerald-700",
                  )}
                >
                  {result.remainingDays}
                </p>
              </div>
            </div>

            <Progress
              value={result.percent}
              tone={
                result.risk === "risk"
                  ? "critical"
                  : result.risk === "watch"
                    ? "warning"
                    : "positive"
              }
              className="mt-4 h-2"
            />
            <p className="mt-2 text-right text-xs tabular-nums text-muted-foreground">
              {Math.round(result.percent)}%
            </p>

            <div className="mt-4">
              <p className="text-xs font-medium text-muted-foreground">
                {ui.toolRadarPreviewTitle}
              </p>
              <ResidencyTimeline
                stays={stays.filter(
                  (stay) => stay.startDate && stay.endDate,
                )}
                windowStart={windowStart}
                today={today}
                thresholdDays={result.thresholdDays}
                risk={result.risk}
                ui={ui}
              />
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                {ui.toolRadarPreviewHint}
              </p>
            </div>
          </>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            {ui.toolNoStays}
          </p>
        )}

        {result && (
          <div className="mt-5 rounded-md border border-border bg-muted/30 p-3">
            <div className="flex items-start gap-2">
              <Mail className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs font-medium text-foreground">
                  {ui.reminderLeadTitle}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                  {ui.reminderLeadHint}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {ui.reminderProjectedDate}:{" "}
                  <span className="font-medium tabular-nums text-foreground">
                    {formatDate(reminderTargetDate, language)}
                  </span>
                </p>
              </div>
            </div>

            {reminderStatus === "done" ? (
              <p className="mt-2 text-xs font-medium text-emerald-700">
                {ui.reminderSuccess}
              </p>
            ) : (
              <form
                className="mt-2 flex flex-col gap-2 sm:flex-row"
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  void submitReminder();
                }}
              >
                <label
                  className="sr-only"
                  htmlFor="reminder-email"
                >
                  {ui.reminderEmailLabel}
                </label>
                <input
                  id="reminder-email"
                  type="email"
                  value={reminderEmail}
                  onChange={(event) => setReminderEmail(event.target.value)}
                  placeholder={ui.reminderEmailLabel}
                  disabled={reminderStatus === "submitting"}
                  className="h-9 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={reminderStatus === "submitting"}
                >
                  {ui.reminderSubmit}
                </Button>
              </form>
            )}
            {reminderStatus === "error" && (
              <p className="mt-2 text-xs text-destructive">{reminderError}</p>
            )}
            <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
              {ui.reminderPrivacy}
            </p>
          </div>
        )}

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

        {plan !== "pro" && (
          <div className="mt-3 rounded-md border border-dashed border-border p-3">
            <div className="flex items-start gap-2">
              <Lock className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
              <p className="text-xs leading-relaxed text-muted-foreground">
                {ui.toolProReminderHint}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 w-full whitespace-normal leading-4"
              onClick={() => router.push("/pricing")}
            >
              <Crown className="size-4" />
              {ui.residencyUpgradeCta}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
