"use client";

import * as ScrollArea from "@radix-ui/react-scroll-area";
import { Hash, Volume2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { SegmentStat, SegmentStats } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useWordFilters } from "@/store/use-word-filters";

interface RootRailProps {
  stats?: SegmentStats;
  isLoading?: boolean;
  onSpeak: (text: string, audioUrl?: string | null) => void;
}

export function RootRail({ stats, isLoading = false, onSpeak }: RootRailProps) {
  const frag = useWordFilters((state) => state.frag);
  const type = useWordFilters((state) => state.type);
  const setFragment = useWordFilters((state) => state.setFragment);
  const setType = useWordFilters((state) => state.setType);

  const roots = stats?.root ?? [];

  function toggleRoot(root: SegmentStat) {
    if (frag === root.text && type === "root") {
      setFragment("");
      setType("");
      return;
    }
    setFragment(root.text);
    setType("root");
  }

  return (
    <aside className="min-h-0 border-r border-slate-200 bg-white/70">
      <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
        <div className="flex items-center gap-2 font-semibold text-slate-950">
          <Hash className="size-4 text-rose-600" aria-hidden="true" />
          词根
        </div>
        <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">{roots.length}</span>
      </div>

      <ScrollArea.Root className="h-[calc(100vh-184px)] min-h-[320px]">
        <ScrollArea.Viewport className="h-full w-full">
          <div className="space-y-1 p-3">
            {isLoading ? (
              <div className="px-2 py-3 text-sm text-slate-500">加载词根...</div>
            ) : null}
            {!isLoading && !roots.length ? (
              <div className="px-2 py-3 text-sm text-slate-500">暂无词根统计</div>
            ) : null}
            {roots.map((root) => {
              const active = frag === root.text && type === "root";
              return (
                <div
                  key={`${root.text}-${root.type}`}
                  className={cn(
                    "grid w-full grid-cols-[1fr_auto] items-start gap-2 rounded-lg border px-3 py-2 text-left transition",
                    active
                      ? "border-rose-300 bg-rose-50 text-rose-950"
                      : "border-transparent bg-transparent text-slate-800 hover:border-slate-200 hover:bg-white",
                  )}
                >
                  <button type="button" className="min-w-0 text-left" onClick={() => toggleRoot(root)}>
                    <span className="block truncate font-semibold">{root.text}</span>
                    <span className="mt-0.5 block truncate text-xs text-slate-500">{root.meaning || root.phon || "未补充释义"}</span>
                  </button>
                  <span className="flex items-center gap-1">
                    <span className="rounded-md bg-white px-1.5 py-0.5 text-xs tabular-nums text-slate-500 shadow-sm">
                      {root.count}
                    </span>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      aria-label={`朗读 ${root.text}`}
                      title={`朗读 ${root.text}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onSpeak(root.text, root.audio_url);
                      }}
                    >
                      <Volume2 aria-hidden="true" />
                    </Button>
                  </span>
                </div>
              );
            })}
          </div>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar className="flex w-2.5 touch-none select-none bg-transparent p-0.5" orientation="vertical">
          <ScrollArea.Thumb className="relative flex-1 rounded-full bg-slate-300" />
        </ScrollArea.Scrollbar>
      </ScrollArea.Root>
    </aside>
  );
}
