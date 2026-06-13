import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { WordDetail } from "@/components/word-detail";
import type { WordEntry } from "@/lib/types";

const word: WordEntry = {
  id: 101,
  word: "morning",
  phonetic: "/ˈmɔːrnɪŋ/",
  definition: "早晨；上午",
  definition_en: "the early part of the day",
  audio_url: "/api/audio?text=morning&type=2",
  decomposed: true,
  segments: [
    { text: "morn", type: "root", phon: "mɔːrn", meaning: "早晨；黎明", audio_url: "/api/audio?text=morn&type=2" },
    { text: "ing", type: "suffix", phon: "ɪŋ", meaning: "名词后缀", audio_url: "/api/audio?text=ing&type=2" },
  ],
};

describe("WordDetail", () => {
  it("renders decomposed word, bilingual definitions, segment table, and audio controls", () => {
    render(<WordDetail word={word} onSpeak={vi.fn()} />);

    expect(screen.getAllByText("morn").length).toBeGreaterThan(0);
    expect(screen.getAllByText("ing").length).toBeGreaterThan(0);
    expect(screen.getByText("/ˈmɔːrnɪŋ/")).toBeInTheDocument();
    expect(screen.getByText("早晨；上午")).toBeInTheDocument();
    expect(screen.getByText("the early part of the day")).toBeInTheDocument();
    expect(screen.getByText("名词后缀")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "朗读 morning" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "朗读 morn" })).toBeInTheDocument();
  });
});
