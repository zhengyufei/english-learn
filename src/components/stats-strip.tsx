import { BookOpen, CheckCircle2, Clock3 } from "lucide-react";

import type { Counts } from "@/lib/types";
import { cn } from "@/lib/utils";

interface StatsStripProps {
  counts?: Counts;
  isLoading?: boolean;
}

const items = [
  { key: "total", label: "单词", icon: BookOpen, className: "border-blue-200 bg-blue-50 text-blue-700" },
  { key: "done", label: "已拆解", icon: CheckCircle2, className: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  { key: "pending", label: "待拆解", icon: Clock3, className: "border-amber-200 bg-amber-50 text-amber-800" },
] as const;

export function StatsStrip({ counts, isLoading = false }: StatsStripProps) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((item) => {
        const Icon = item.icon;
        const value = counts?.[item.key] ?? (isLoading ? "..." : 0);
        return (
          <div key={item.key} className={cn("rounded-lg border px-3 py-2", item.className)}>
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <Icon className="size-3.5" aria-hidden="true" />
              <span>{item.label}</span>
            </div>
            <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
          </div>
        );
      })}
    </div>
  );
}

