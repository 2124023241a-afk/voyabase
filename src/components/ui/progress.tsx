import { cn } from "@/lib/utils";

interface ProgressProps {
  value: number;
  tone?: "auto" | "positive" | "warning" | "critical" | "accent";
  className?: string;
}

export function Progress({
  value,
  tone = "auto",
  className,
}: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, value));
  const barClass =
    tone === "auto"
      ? clamped >= 100
        ? "bg-red-500"
        : clamped >= 90
          ? "bg-amber-500"
          : "bg-emerald-600"
      : tone === "positive"
        ? "bg-emerald-600"
      : tone === "warning"
          ? "bg-amber-500"
          : tone === "critical"
            ? "bg-red-500"
            : "bg-teal-600";

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn("overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-300 ease-out",
          barClass,
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
