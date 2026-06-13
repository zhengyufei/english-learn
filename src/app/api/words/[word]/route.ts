import { NextResponse } from "next/server";

import { queries } from "@/server/db";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ word: string }> }) {
  const { word } = await context.params;
  const entry = queries.getByWord(decodeURIComponent(word).toLowerCase());
  if (!entry) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(entry);
}
