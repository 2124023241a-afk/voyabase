import { Progress } from "@/components/ui/progress";
import { calculateBudgetSummary } from "@/lib/budget";
import { formatMoney } from "@/lib/format";
import type { UiText } from "@/lib/i18n";
import { displayPlace } from "@/lib/localize";
import type { Language, Stay } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ActiveBudgetCard({
  ui,
  language,
  stay,
  summary,
}: {
  ui: UiText;
  language: Language;
  stay: Stay;
  summary: ReturnType<typeof calculateBudgetSummary>;
}) {
  return (
    <section className="rounded-md border border-border bg-card p-4 shadow-card">
      <p className="text-xs font-medium text-muted-foreground">
        {ui.financeOverview}
      </p>
      <p className="mt-1 truncate text-sm font-semibold">
        {displayPlace(stay, language)}
      </p>

      <div className="mt-3 space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">{ui.budgetProgress}</span>
          <span className="font-medium">
            {Math.round(summary.ratio * 100)}%
          </span>
        </div>
        <Progress
          value={summary.ratio * 100}
          tone={summary.ratio >= 1 ? "critical" : "positive"}
          className="h-2"
        />
      </div>

      <dl className="mt-3 space-y-1.5 text-sm">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted-foreground">{ui.spent}</dt>
          <dd className="font-medium">
            {formatMoney(summary.spent, stay.budgetCurrency, language)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted-foreground">{ui.remaining}</dt>
          <dd
            className={cn(
              "font-medium",
              summary.ratio >= 1 ? "text-destructive" : "text-emerald-700",
            )}
          >
            {formatMoney(
              stay.budgetAmount - summary.spent,
              stay.budgetCurrency,
              language,
            )}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-border pt-1.5">
          <dt className="text-muted-foreground">{ui.net}</dt>
          <dd className="font-medium">
            {formatMoney(summary.net, stay.budgetCurrency, language)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
