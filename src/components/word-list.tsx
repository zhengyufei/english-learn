"use client";

import * as ScrollArea from "@radix-ui/react-scroll-area";

import { Badge } from "@/components/ui/badge";
import { SegmentedWord } from "@/components/segmented-word";
import type { WordEntry } from "@/lib/types";
import { cn } from "@/lib/utils";

interface WordListProps {
  words?: WordEntry[];
  selectedWord: string | null;
  isLoading?: boolean;
  onSelect: (word: string) => void;
}

export function WordList({ words = [], selectedWord, isLoading = false, onSelect }: WordListProps) {
  return (
    <section className="min-h-0 border-r border-slate-200 bg-slate-50/80">
      <div className="flex h-14 items-center justify-between border-b border-slate-200 bg-white/70 px-4">
        <div className="font-semibold text-slate-950">单词</div>
        <span className="text-sm text-slate-500">{isLoading ? "..." : words.length}</span>
      </div>

      <ScrollArea.Root className="h-[calc(100vh-184px)] min-h-[320px]">
        <ScrollArea.Viewport className="h-full w-full">
          <div className="space-y-1 p-3">
            {isLoading ? <div className="px-2 py-3 text-sm text-slate-500">加载单词...</div> : null}
            {!isLoading && !words.length ? (
              <div className="px-2 py-3 text-sm text-slate-500">没有匹配的单词</div>
            ) : null}
            {words.map((word) => {
              const active = selectedWord === word.word;
              return (
                <button
                  key={word.id}
                  type="button"
                  className={cn(
                    "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition",
                    active
                      ? "border-blue-300 bg-blue-50 shadow-sm"
                      : "border-transparent bg-white hover:border-slate-200 hover:bg-white",
                  )}
                  onClick={() => onSelect(word.word)}
                >
                  <span className="min-w-0">
                    <SegmentedWord
                      word={word.word}
                      segments={word.decomposed ? word.segments : []}
                      size="sm"
                      className="max-w-full"
                    />
                    {word.phonetic ? <span className="mt-1 block truncate text-xs text-slate-500">{word.phonetic}</span> : null}
                  </span>
                  {word.decomposed ? null : <Badge tone="amber">待拆解</Badge>}
                </button>
              );
            })}
          </div>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar className="flex w-2.5 touch-none select-none bg-transparent p-0.5" orientation="vertical">
          <ScrollArea.Thumb className="relative flex-1 rounded-full bg-slate-300" />
        </ScrollArea.Scrollbar>
      </ScrollArea.Root>
    </section>
  );
}

