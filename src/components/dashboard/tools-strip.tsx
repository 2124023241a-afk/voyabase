import Link from "next/link";
import { Wrench } from "lucide-react";

import type { UiText } from "@/lib/i18n";

export function ToolsStrip({ ui }: { ui: UiText }) {
  return (
    <section className="mt-6 flex min-h-20 flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 shadow-card">
      <div className="flex items-center gap-3">
        <div className="flex size-9 items-center justify-center rounded-md border border-teal-200 bg-teal-50 text-teal-700">
          <Wrench className="size-4" />
        </div>
        <div>
          <p className="text-sm font-semibold">{ui.toolsTitle}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {ui.toolsHint}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link
          href="/tools/tax-residency"
          className="inline-flex h-8 items-center whitespace-nowrap rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
        >
          {ui.toolsResidency}
        </Link>
        <Link
          href="/tools/schengen"
          className="inline-flex h-8 items-center whitespace-nowrap rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
        >
          {ui.toolsSchengen}
        </Link>
        <Link
          href="/compare"
          className="inline-flex h-8 items-center whitespace-nowrap rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
        >
          {ui.compareTitle}
        </Link>
      </div>
    </section>
  );
}
