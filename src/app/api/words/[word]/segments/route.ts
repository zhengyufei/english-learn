import { NextRequest, NextResponse } from "next/server";

import { queries } from "@/server/db";

export const runtime = "nodejs";

export async function PUT(request: NextRequest, context: { params: Promise<{ word: string }> }) {
  const { word } = await context.params;
  const id = Number(word);
  const body = await request.json().catch(() => null);
  if (!Number.isFinite(id)) return NextResponse.json({ error: "word id is required" }, { status: 400 });
  if (!body || !Array.isArray(body.segments) || !body.segments.length) {
    return NextResponse.json({ error: "segments array is required" }, { status: 400 });
  }

  const entry = queries.setSegments(id, body);
  if (!entry) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(entry);
}
