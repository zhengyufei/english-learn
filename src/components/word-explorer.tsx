"use client";

import * as React from "react";
import { AlertCircle, Boxes } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { FilterToolbar } from "@/components/filter-toolbar";
import { RootRail } from "@/components/root-rail";
import { StatsStrip } from "@/components/stats-strip";
import { WordDetail } from "@/components/word-detail";
import { WordList } from "@/components/word-list";
import { fetchCounts, fetchSegmentStats, fetchWord, fetchWords } from "@/lib/api-client";
import type { WordFilters } from "@/lib/types";
import { useWordFilters } from "@/store/use-word-filters";

function speakWithFallback(text: string, audioUrl?: string | null) {
  if (!text || typeof window === "undefined") return;

  if (audioUrl) {
    const audio = new Audio(audioUrl);
    audio.play().catch(() => speakWithSpeechSynthesis(text));
    return;
  }

  speakWithSpeechSynthesis(text);
}

function speakWithSpeechSynthesis(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

export function WordExplorer() {
  const q = useWordFilters((state) => state.q);
  const frag = useWordFilters((state) => state.frag);
  const type = useWordFilters((state) => state.type);
  const status = useWordFilters((state) => state.status);
  const selectedWord = useWordFilters((state) => state.selectedWord);
  const selectWord = useWordFilters((state) => state.selectWord);
  const filters = React.useMemo<WordFilters>(() => ({ q, frag, type, status }), [q, frag, type, status]);

  const countsQuery = useQuery({
    queryKey: ["counts"],
    queryFn: fetchCounts,
  });

  const segmentsQuery = useQuery({
    queryKey: ["segments"],
    queryFn: fetchSegmentStats,
  });

  const wordsQuery = useQuery({
    queryKey: ["words", filters],
    queryFn: () => fetchWords(filters),
  });

  React.useEffect(() => {
    if (!wordsQuery.data?.length) {
      if (selectedWord) selectWord(null);
      return;
    }

    if (!selectedWord || !wordsQuery.data.some((word) => word.word === selectedWord)) {
      selectWord(wordsQuery.data[0].word);
    }
  }, [selectWord, selectedWord, wordsQuery.data]);

  const detailQuery = useQuery({
    queryKey: ["word", selectedWord],
    queryFn: () => fetchWord(selectedWord ?? ""),
    enabled: Boolean(selectedWord),
  });

  const error = wordsQuery.error || countsQuery.error || segmentsQuery.error || detailQuery.error;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950">
      <header className="border-b border-slate-200 bg-white px-4 py-4 lg:px-6">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-blue-700">
              <Boxes className="size-4" aria-hidden="true" />
              New Concept English Root Memory
            </div>
            <h1 className="mt-1 text-2xl font-semibold tracking-normal text-slate-950">词根单词本</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              按词根、前缀、后缀和连接成分浏览单词，结合 IPA 与中英释义记忆。
            </p>
          </div>
          <StatsStrip counts={countsQuery.data} isLoading={countsQuery.isLoading} />
        </div>
      </header>

      <FilterToolbar />

      {error ? (
        <div className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 lg:px-6">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="size-4" aria-hidden="true" />
            {error instanceof Error ? error.message : "接口加载失败"}
          </span>
        </div>
      ) : null}

      <main className="grid min-h-[calc(100vh-184px)] grid-cols-1 lg:grid-cols-[280px_360px_minmax(0,1fr)]">
        <RootRail
          stats={segmentsQuery.data}
          isLoading={segmentsQuery.isLoading}
          onSpeak={speakWithFallback}
        />
        <WordList
          words={wordsQuery.data}
          selectedWord={selectedWord}
          isLoading={wordsQuery.isLoading}
          onSelect={selectWord}
        />
        <WordDetail
          word={detailQuery.data ?? null}
          isLoading={detailQuery.isLoading && Boolean(selectedWord)}
          onSpeak={speakWithFallback}
        />
      </main>
    </div>
  );
}
