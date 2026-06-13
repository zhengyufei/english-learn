import { NextRequest, NextResponse } from "next/server";

import { queries } from "@/server/db";

export const runtime = "nodejs";

export async function PUT(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body?.text || !body?.type) {
    return NextResponse.json({ error: "text and type are required" }, { status: 400 });
  }
  return NextResponse.json(queries.updateRoot(body));
}
