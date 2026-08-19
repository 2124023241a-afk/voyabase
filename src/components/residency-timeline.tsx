import { RESIDENCY_WINDOW_DAYS, type ResidencyRisk } from "@/lib/residency";
import { cn } from "@/lib/utils";
import { messages } from "@/lib/i18n";

export interface ResidencyTimelineStay {
  id: string;
  startDate: string;
  endDate: string;
}

export function ResidencyTimeline({
  stays,
  windowStart,
  today,
  thresholdDays,
  risk,
  ui,
}: {
  stays: ResidencyTimelineStay[];
  windowStart: string;
  today: string;
  thresholdDays: number | null;
  risk: ResidencyRisk;
  ui: ReturnType<typeof messages>;
}) {
  const thresholdPercent = thresholdDays
    ? (thresholdDays / RESIDENCY_WINDOW_DAYS) * 100
    : null;

  function percentOfWindow(date: string): number {
    const start = new Date(`${windowStart}T00:00:00.000Z`).getTime();
    const target = new Date(`${date}T00:00:00.000Z`).getTime();
    return Math.min(
      100,
      Math.max(0, ((target - start) / 86_400_000) * (100 / RESIDENCY_WINDOW_DAYS)),
    );
  }

  return (
    <div className="mt-3">
      <div className="relative h-8 overflow-hidden rounded-md border border-border bg-muted/50">
        <div className="absolute inset-y-1 left-0 w-px bg-foreground/20" />
        <div className="absolute inset-y-1 right-0 w-px bg-foreground/20" />
        <div className="absolute inset-y-1 left-1/2 w-px bg-foreground/10" />
        {stays.map((stay) => {
          const left = percentOfWindow(stay.startDate);
          const right = percentOfWindow(stay.endDate);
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