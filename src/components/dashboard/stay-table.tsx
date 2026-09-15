import { CalendarPlus, MapPin, Pencil, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { RuleVerifiedHint } from "@/components/rule-verified-hint";
import { calculateBudgetSummary } from "@/lib/budget";
import { formatDate, formatMoney } from "@/lib/format";
import { statusLabel, visaTypeLabel, type UiText } from "@/lib/i18n";
import { countryName, localizeCityName } from "@/lib/localize";
import { visaRuleInfo } from "@/lib/rule-sources";
import {
  daysUntilEnd,
  daysUntilStart,
  stayDurationDays,
  stayStatus,
} from "@/lib/stay-utils";
import type { Language, Stay } from "@/lib/types";
import { cn } from "@/lib/utils";

function statusVariant(stay: Stay, today: string) {
  const status = stayStatus(stay, today);
  return status === "active"
    ? ("active" as const)
    : status === "upcoming"
      ? ("upcoming" as const)
      : ("ended" as const);
}

export function StayTable({
  ui,
  language,
  stays,
  today,
  budgetSummaries,
  visaDaysLeftOf,
  onNewStay,
  onEditStay,
  onDeleteStay,
  onImportCalendar,
}: {
  ui: UiText;
  language: Language;
  stays: Stay[];
  today: string;
  budgetSummaries: Map<
    string,
    ReturnType<typeof calculateBudgetSummary>
  >;
  visaDaysLeftOf: (stay: Stay) => number;
  onNewStay: () => void;
  onEditStay: (stay: Stay) => void;
  onDeleteStay: (stay: Stay) => void;
  onImportCalendar?: () => void;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
      <div className="flex items-center justify-between border-b border-border bg-card/80 px-5 py-4">
        <h2 className="text-base font-semibold tracking-tight">
          {ui.allStays}
        </h2>
        <div className="flex items-center gap-2">
          {onImportCalendar && (
            <Button variant="outline" size="sm" onClick={onImportCalendar}>
              <CalendarPlus className="size-4" />
              {ui.importCalendar}
            </Button>
          )}
          <span className="rounded-md border border-border bg-muted/50 px-2 py-1 text-xs font-medium text-muted-foreground tabular-nums">
            {stays.length} · {ui.current}
          </span>
        </div>
      </div>

      {stays.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-20 text-center">
          <div className="flex size-12 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700">
            <MapPin className="size-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">{ui.noStays}</p>
            <p className="mx-auto mt-1 max-w-xs text-xs text-muted-foreground">
              {ui.emptyStaysHint}
            </p>
          </div>
          <Button onClick={onNewStay}>
            <Plus className="size-4" />
            {ui.createFirstStay}
          </Button>
        </div>
      ) : (
        <div>
          <div className="hidden grid-cols-[minmax(110px,1.5fr)_minmax(130px,1.3fr)_84px_100px_104px_72px] gap-3 border-b border-border bg-muted/60 px-5 py-2.5 text-xs font-medium text-muted-foreground md:grid">
            <span>{ui.cityCountry}</span>
            <span>{ui.period}</span>
            <span>{ui.status}</span>
            <span>{ui.visa}</span>
            <span>{ui.budget}</span>
            <span className="text-right">{ui.actions}</span>
          </div>

          <ul className="divide-y divide-border">
            {stays.map((stay) => {
              const status = stayStatus(stay, today);
              const endDays = daysUntilEnd(stay, today);
              const duration = stayDurationDays(stay);
              const budgetSummary = budgetSummaries.get(stay.id);
              const visaDaysLeft = visaDaysLeftOf(stay);
              const visaAtRisk = status !== "ended" && visaDaysLeft <= 14;

              return (
                <li
                  key={stay.id}
                  className="grid gap-3 px-5 py-4 transition-colors hover:bg-muted/30 md:grid-cols-[minmax(110px,1.5fr)_minmax(130px,1.3fr)_84px_100px_104px_72px] md:items-center md:gap-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {localizeCityName(stay.city, language)}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {countryName(stay.countryCode, language)} ·{" "}
                      {stay.countryCode}
                    </p>
                  </div>

                  <div className="min-w-0 text-sm">
                    <p className="truncate">
                      {formatDate(stay.startDate, language)} –{" "}
                      {formatDate(stay.endDate, language)}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {duration} {ui.nights}
                      {status === "active" &&
                        ` · ${endDays} ${ui.days} ${ui.endsIn}`}
                      {status === "upcoming" &&
                        ` · ${daysUntilStart(stay, today)} ${ui.days} ${ui.startsIn}`}
                      {status === "ended" &&
                        ` · ${Math.abs(endDays)} ${ui.days} ${ui.endedAgo}`}
                    </p>
                  </div>

                  <div>
                    <Badge variant={statusVariant(stay, today)}>
                      {statusLabel(language, status)}
                    </Badge>
                  </div>

                  <div className="min-w-0 text-sm">
                    <p className="truncate">
                      {visaTypeLabel(language, stay.visaType)}
                    </p>
                    <p
                      className={cn(
                        "mt-0.5 text-xs",
                        visaAtRisk
                          ? "font-medium text-amber-700"
                          : "text-muted-foreground",
                      )}
                    >
                      {status === "ended"
                        ? ui.noVisaDays
                        : `${visaDaysLeft} ${ui.days}`}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium tabular-nums">
                      {formatMoney(
                        stay.budgetAmount,
                        stay.budgetCurrency,
                        language,
                      )}
                    </p>
                    {budgetSummary && budgetSummary.spent > 0 && (
                      <Progress
                        value={budgetSummary.ratio * 100}
                        tone={
                          budgetSummary.ratio >= 1 ? "critical" : "positive"
                        }
                        className="mt-1 h-1 w-24"
                      />
                    )}
                  </div>

                  <div className="flex items-center justify-start gap-1 md:justify-end">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEditStay(stay)}
                      title={ui.editStay}
                      aria-label={ui.editStay}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDeleteStay(stay)}
                      title={ui.deleteStay}
                      aria-label={ui.deleteStay}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>

          {stays.length > 0 && (
            <div className="border-t border-border bg-muted/40 px-5 py-2">
              <RuleVerifiedHint
                info={visaRuleInfo(stays[0].countryCode)}
                language={language}
                label={countryName(stays[0].countryCode, language)}
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
