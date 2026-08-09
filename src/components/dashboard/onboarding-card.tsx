import { BellRing, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { UiText } from "@/lib/i18n";

export function OnboardingCard({
  ui,
  onNewStay,
  onNewTransaction,
  onScrollToAlerts,
  onDismiss,
}: {
  ui: UiText;
  onNewStay: () => void;
  onNewTransaction: () => void;
  onScrollToAlerts: () => void;
  onDismiss: () => void;
}) {
  return (
    <section className="mb-6 rounded-md border border-border bg-card p-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">{ui.getStarted}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {ui.getStartedHint}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={onDismiss}>
          {ui.gotIt}
        </Button>
      </div>

      <ol className="mt-4 grid gap-3 sm:grid-cols-3">
        <li className="flex gap-3">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-foreground text-xs font-semibold text-background">
            1
          </span>
          <div>
            <p className="text-sm font-medium">{ui.stepCreateStay}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {ui.stepCreateStayDesc}
            </p>
            <Button variant="outline" size="sm" className="mt-2" onClick={onNewStay}>
              <Plus className="size-4" />
              {ui.newStay}
            </Button>
          </div>
        </li>
        <li className="flex gap-3">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-foreground text-xs font-semibold text-background">
            2
          </span>
          <div>
            <p className="text-sm font-medium">{ui.stepAddTransaction}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {ui.stepAddTransactionDesc}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={onNewTransaction}
            >
              <Plus className="size-4" />
              {ui.newTransaction}
            </Button>
          </div>
        </li>
        <li className="flex gap-3">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-foreground text-xs font-semibold text-background">
            3
          </span>
          <div>
            <p className="text-sm font-medium">{ui.stepCheckAlerts}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {ui.stepCheckAlertsDesc}
            </p>
            <Button variant="outline" size="sm" className="mt-2" onClick={onScrollToAlerts}>
              <BellRing className="size-4" />
              {ui.alerts}
            </Button>
          </div>
        </li>
      </ol>
    </section>
  );
}
