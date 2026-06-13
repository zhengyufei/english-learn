"use client";

import { create } from "zustand";

import type { SegmentType, WordFilters, WordStatus } from "@/lib/types";

interface WordFilterStore extends WordFilters {
  selectedWord: string | null;
  setQuery: (q: string) => void;
  setFragment: (frag: string) => void;
  setType: (type: "" | SegmentType) => void;
  setStatus: (status: WordStatus) => void;
  selectWord: (word: string | null) => void;
  reset: () => void;
}

const initialFilters: WordFilters = {
  q: "",
  frag: "",
  type: "",
  status: "all",
};

export const useWordFilters = create<WordFilterStore>((set) => ({
  ...initialFilters,
  selectedWord: null,
  setQuery: (q) => set({ q }),
  setFragment: (frag) => set({ frag }),
  setType: (type) => set({ type }),
  setStatus: (status) => set({ status }),
  selectWord: (selectedWord) => set({ selectedWord }),
  reset: () => set({ ...initialFilters, selectedWord: null }),
}));

