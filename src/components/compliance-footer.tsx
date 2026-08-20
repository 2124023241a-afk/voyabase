import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import { messages } from "@/lib/i18n";
import type { Language } from "@/lib/types";

export function ComplianceFooter({ language }: { language: Language }) {
  const ui = messages(language);
  return (
    <footer className="mx-auto w-full max-w-7xl px-4 pb-6 pt-2">
      <div className="flex items-start gap-2 rounded-md border border-border bg-card/60 px-3 py-2.5 text-xs text-muted-foreground">
        <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
        <p>{ui.complianceDisclaimer}</p>
      </div>
      <div className="mt-2 flex items-center gap-3 px-1 text-xs text-muted-foreground">
        <Link href="/pricing" className="hover:text-foreground">
          {ui.pricing}
        </Link>
        <Link href="/data" className="hover:text-foreground">
          {ui.dataSourcesTitle}
        </Link>
        <Link href="/privacy" className="hover:text-foreground">
          {ui.privacyPolicy}
        </Link>
        <Link href="/terms" className="hover:text-foreground">
          {ui.termsOfService}
        </Link>
      </div>
    </footer>
  );
}
