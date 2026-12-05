import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-[calc(var(--radius-md)-2px)] border px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-foreground text-background",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        active:
          "border-emerald-700/15 bg-emerald-50/85 text-emerald-800",
        upcoming: "border-sky-700/15 bg-sky-50/85 text-sky-800",
        ended: "border-neutral-200 bg-muted text-muted-foreground",
        warning: "border-amber-700/15 bg-amber-50/85 text-amber-800",
        critical: "border-red-700/15 bg-red-50/85 text-red-800",
        outline: "border-border bg-card text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
