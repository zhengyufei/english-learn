import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium", {
  variants: {
    tone: {
      slate: "border-slate-200 bg-slate-50 text-slate-700",
      blue: "border-blue-200 bg-blue-50 text-blue-700",
      amber: "border-amber-200 bg-amber-50 text-amber-800",
      green: "border-emerald-200 bg-emerald-50 text-emerald-700",
      rose: "border-rose-200 bg-rose-50 text-rose-700",
    },
  },
  defaultVariants: {
    tone: "slate",
  },
});

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

