import { NextRequest, NextResponse } from "next/server";

import type { SegmentType, WordStatus } from "@/lib/types";
import { queries } from "@/server/db";

export const runtime = "nodejs";

const SEGMENT_TYPES = new Set<SegmentType>(["prefix", "root", "suffix", "connector"]);
const WORD_STATUSES = new Set<WordStatus>(["all", "done", "pending"]);

function parseSegmentType(value: string | null): "" | SegmentType {
  if (!value) return "";
  return SEGMENT_TYPES.has(value as SegmentType) ? (value as SegmentType) : "";
}

function parseStatus(value: string | null): WordStatus {
  if (!value) return "all";
  return WORD_STATUSES.has(value as WordStatus) ? (value as WordStatus) : "all";
}

export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  return NextResponse.json(queries.list({
    q: searchParams.get("q")?.trim() ?? "",
    frag: searchParams.get("frag")?.trim() ?? "",
    type: parseSegmentType(searchParams.get("type")?.trim() ?? null),
    status: parseStatus(searchParams.get("status")),
  }));
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "invalid json" }, { status: 400 });

  if (Array.isArray(body.words)) {
    const inserted = body.words
      .filter((word: unknown) => typeof word === "string" && word.trim())
      .map((word: string) => queries.upsertWord({ word }));
    return NextResponse.json({ inserted: inserted.length, words: inserted });
  }

  if (!body.word || typeof body.word !== "string" || !body.word.trim()) {
    return NextResponse.json({ error: "word is required" }, { status: 400 });
  }

  return NextResponse.json(queries.upsertWord(body));
}
