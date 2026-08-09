import { Badge } from "@/components/ui/badge";
import { localizeCityName } from "@/lib/localize";
import type { UiText } from "@/lib/i18n";
import type { DerivedAlert, Language, Stay } from "@/lib/types";
import { cn } from "@/lib/utils";

export function DashboardAlerts({
  ui,
  language,
  alerts,
  stayById,
}: {
  ui: UiText;
  language: Language;
  alerts: DerivedAlert[];
  stayById: Map<string, Stay>;
}) {
  return (
    <section
      id="alerts"
      className="rounded-md border border-border bg-card shadow-card"
    >
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">{ui.alerts}</h2>
      </div>
      <div className="space-y-2 p-3">
        {alerts.length === 0 ? (
          <p className="px-1 py-2 text-sm text-muted-foreground">
            {ui.noAlerts}
          </p>
        ) : (
          alerts.map((alert) => {
            const stay = stayById.get(alert.stayId);
            if (!stay) return null;
            return (
              <div
                key={alert.id}
                className={cn(
                  "rounded-md border px-3 py-2.5",
                  alert.severity === "critical"
                    ? "border-red-200 bg-red-50/60"
                    : "border-amber-200 bg-amber-50/60",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {localizeCityName(stay.city, language)}
                  </p>
                  <Badge
                    variant={
                      alert.severity === "critical" ? "critical" : "warning"
                    }
                  >
                    {alert.days} {ui.days}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {alert.kind === "budget-over"
                    ? `${ui.overBudget} · ${alert.days}%`
                    : alert.kind === "visa-expiring"
                      ? `${ui.visaExpiring} · ${ui.visaRemaining} ${alert.days} ${ui.days}`
                      : `${ui.stayEnding} · ${alert.days} ${ui.days} ${ui.endsIn}`}
                </p>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
