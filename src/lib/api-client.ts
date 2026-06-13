import type { Counts, SegmentStats, WordEntry, WordFilters } from "@/lib/types";

function apiUrl(path: string) {
  const origin = typeof window === "undefined" ? "http://localhost" : window.location.origin;
  return new URL(path, origin);
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(apiUrl(path), { headers: { accept: "application/json" } });
  if (!response.ok) {
    throw new Error(`GET ${path.split("?")[0]} failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export async function fetchWords(filters: Partial<WordFilters> = {}): Promise<WordEntry[]> {
  const normalized: WordFilters = {
    q: filters.q ?? "",
    frag: filters.frag ?? "",
    type: filters.type ?? "",
    status: filters.status ?? "all",
  };
  const url = apiUrl("/api/words");
  if (normalized.q) url.searchParams.set("q", normalized.q);
  if (normalized.frag) url.searchParams.set("frag", normalized.frag);
  if (normalized.type) url.searchParams.set("type", normalized.type);
  if (normalized.status !== "all") url.searchParams.set("status", normalized.status);
  return getJson<WordEntry[]>(`${url.pathname}${url.search}`);
}

export function fetchWord(word: string) {
  return getJson<WordEntry>(`/api/words/${encodeURIComponent(word)}`);
}

export function fetchCounts() {
  return getJson<Counts>("/api/counts");
}

export function fetchSegmentStats() {
  return getJson<SegmentStats>("/api/segments");
}
