import type { ReactNode } from "react";

import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import type { Language } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PageHeading({
  language,
  path,
  label,
  title,
  description,
  titleClassName = "mt-3 text-3xl font-semibold tracking-tight",
}: {
  language: Language;
  path: string;
  label?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  titleClassName?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        {label && (
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
        )}
        <h1 className={cn(titleClassName, label && "mt-3")}>{title}</h1>
        {description && (
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      <div className={cn("shrink-0", label ? "pt-7" : "")}>
        <ToolLanguageSwitch language={language} path={path} />
      </div>
    </div>
  );
}