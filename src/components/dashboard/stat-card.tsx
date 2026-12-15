import { cn } from "@/lib/utils";

export function StatCard({
  icon,
  label,
  value,
  hint,
  tone = "default",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "active" | "warning" | "critical";
}) {
  const toneClasses = {
    active: "border-emerald-700/12 bg-emerald-50/85 text-emerald-700",
    warning: "border-amber-700/12 bg-amber-50/85 text-amber-700",
    critical: "border-red-700/12 bg-red-50/85 text-red-700",
    default: "border-border/75 bg-muted/80 text-muted-foreground",
  } as const;

  return (
    <div className="card-interactive flex min-h-24 items-start gap-3.5 rounded-lg border border-border/80 bg-card/82 p-4 shadow-card backdrop-blur-sm">
      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg border",
          toneClasses[tone],
        )}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 truncate text-xl font-semibold tracking-tight text-foreground tabular-nums">
          {value}
        </p>
        {hint && (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
