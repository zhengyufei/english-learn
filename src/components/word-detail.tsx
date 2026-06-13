"use client";

import { BookMarked, Layers3 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { SegmentedWord } from "@/components/segmented-word";
import { SpeakButton } from "@/components/speak-button";
import { getSegmentClassName, getTypeLabel } from "@/lib/segments";
import type { WordEntry } from "@/lib/types";

interface WordDetailProps {
  word: WordEntry | null;
  isLoading?: boolean;
  onSpeak: (text: string, audioUrl?: string | null) => void;
}

export function WordDetail({ word, isLoading = false, onSpeak }: WordDetailProps) {
  if (isLoading) {
    return (
      <section className="min-h-[320px] bg-white p-6">
        <div className="text-sm text-slate-500">加载详情...</div>
      </section>
    );
  }

  if (!word) {
    return (
      <section className="grid min-h-[320px] place-items-center bg-white p-6 text-center">
        <div>
          <BookMarked className="mx-auto size-10 text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm text-slate-500">选择一个单词查看词根拆解</p>
        </div>
      </section>
    );
  }

  const hasSegments = word.decomposed && word.segments.length > 0;

  return (
    <section className="min-h-[320px] bg-white">
      <div className="border-b border-slate-200 px-5 py-5 lg:px-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <SegmentedWord word={word.word} segments={hasSegments ? word.segments : []} size="lg" />
              <SpeakButton text={word.word} audioUrl={word.audio_url} onSpeak={onSpeak} className="mt-1" />
            </div>
            {word.phonetic ? <p className="mt-2 text-base text-slate-500">{word.phonetic}</p> : null}
          </div>
          {word.decomposed ? <Badge tone="green">已拆解</Badge> : <Badge tone="amber">待拆解</Badge>}
        </div>

        {hasSegments && word.segments.some((segment) => segment.phon) ? (
          <div className="mt-4 flex flex-wrap items-baseline text-xl font-semibold text-slate-700">
            <span className="mr-1 text-slate-400">/</span>
            {word.segments.map((segment, index) => (
              <span key={`${segment.text}-${index}`} className="inline-flex items-baseline">
                <span className={getSegmentClassName(segment, index, word.segments)}>{segment.phon || ""}</span>
                {index < word.segments.length - 1 ? <span className="segment-separator">·</span> : null}
              </span>
            ))}
            <span className="ml-1 text-slate-400">/</span>
          </div>
        ) : null}

        <div className="mt-5 grid gap-2 text-sm">
          {word.definition ? <p className="text-base text-slate-950">{word.definition}</p> : null}
          {word.definition_en ? <p className="text-slate-500">{word.definition_en}</p> : null}
        </div>
      </div>

      <div className="px-5 py-5 lg:px-7">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-950">
          <Layers3 className="size-4 text-blue-600" aria-hidden="true" />
          片段拆解
        </div>

        {hasSegments ? (
          <div className="overflow-hidden rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">片段</th>
                  <th className="px-3 py-2 font-medium">类型</th>
                  <th className="px-3 py-2 font-medium">释义</th>
                  <th className="w-12 px-2 py-2 font-medium">发音</th>
                </tr>
              </thead>
              <tbody>
                {word.segments.map((segment, index) => (
                  <tr key={`${segment.text}-${index}`} className="border-t border-slate-200">
                    <td className="px-3 py-3 align-top">
                      <div className={getSegmentClassName(segment, index, word.segments)}>{segment.text}</div>
                      {segment.phon ? <div className="mt-1 text-xs text-slate-500">/{segment.phon}/</div> : null}
                    </td>
                    <td className="px-3 py-3 align-top text-slate-500">{getTypeLabel(segment.type)}</td>
                    <td className="px-3 py-3 align-top text-slate-700">{segment.meaning || ""}</td>
                    <td className="px-2 py-2 align-top">
                      <SpeakButton
                        text={segment.text}
                        audioUrl={segment.audio_url}
                        onSpeak={onSpeak}
                        className="size-8"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            这个单词还没有拆解信息。
          </div>
        )}
      </div>
    </section>
  );
}

