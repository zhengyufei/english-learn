export type SegmentType = "prefix" | "root" | "suffix" | "connector";

export interface Segment {
  text: string;
  type: SegmentType;
  phon?: string | null;
  meaning?: string | null;
  audio_url?: string | null;
}

export interface WordEntry {
  id: number;
  word: string;
  phonetic?: string | null;
  definition?: string | null;
  definition_en?: string | null;
  audio_url?: string | null;
  decomposed: boolean;
  segments: Segment[];
  created_at?: string;
  updated_at?: string;
}

export interface Counts {
  total: number;
  done: number;
  pending: number;
}

export interface SegmentStat {
  text: string;
  type?: SegmentType;
  meaning?: string | null;
  phon?: string | null;
  audio_url?: string | null;
  count: number;
}

export type SegmentStats = Record<SegmentType, SegmentStat[]>;

export type WordStatus = "all" | "done" | "pending";

export interface WordFilters {
  q: string;
  frag: string;
  type: "" | SegmentType;
  status: WordStatus;
}
