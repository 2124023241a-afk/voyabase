import { BadgeCheck, ExternalLink } from "lucide-react";

import { formatDate } from "@/lib/format";
import { messages } from "@/lib/i18n";
import type { RuleSourceInfo } from "@/lib/rule-sources";
import type { Language } from "@/lib/types";

export function RuleVerifiedHint({
  info,
  language,
  label,
}: {
  info: RuleSourceInfo;
  language: Language;
  label?: string;
}) {
  const ui = messages(language);
  if (!info.lastVerified) return null;
  return (
    <p className="flex items-center gap-1 text-[10px] leading-relaxed text-muted-foreground">
      <BadgeCheck className="size-3 shrink-0 text-emerald-600" />
      <span>
        {label ? `${label} · ` : ""}
        {ui.dataVerified} {formatDate(info.lastVerified, language)}
      </span>
      {info.sourceUrl && (
        <a
          href={info.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 underline underline-offset-2 transition-colors hover:text-foreground"
        >
          {ui.residencySource}
          <ExternalLink className="size-2.5" />
        </a>
      )}
    </p>
  );
}