import { CalendarDays } from "lucide-react";

import type { UiText } from "@/lib/i18n";
import { displayPlace } from "@/lib/localize";
import { daysUntilStart } from "@/lib/stay-utils";
import type { Language, Stay } from "@/lib/types";

export function NextStayCard({
  ui,
  language,
  stay,
  today,
}: {
  ui: UiText;
  language: Language;
  stay: Stay;
  today: string;
}) {
  return (
    <section className="rounded-md border border-border bg-card p-4 shadow-card">
      <p className="text-xs font-medium text-muted-foreground">
        {ui.nextStay}
      </p>
      <div className="mt-2 flex items-center gap-3">
        <div className="flex size-9 items-center justify-center rounded-md border border-sky-200 bg-sky-50 text-sky-700">
          <CalendarDays className="size-4" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {displayPlace(stay, language)}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {daysUntilStart(stay, today)} {ui.days} {ui.startsIn}
          </p>
        </div>
      </div>
    </section>
  );
}
