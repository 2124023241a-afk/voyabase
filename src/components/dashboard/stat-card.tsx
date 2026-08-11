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
    active: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warning: "border-amber-200 bg-amber-50 text-amber-700",
    critical: "border-red-200 bg-red-50 text-red-700",
    default: "border-border bg-muted text-muted-foreground",
  } as const;

  return (
    <div className="card-interactive flex min-h-24 items-start gap-3.5 rounded-lg border border-border bg-card p-5 shadow-card">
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
