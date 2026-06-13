import { NextResponse } from "next/server";

import { queries } from "@/server/db";

export const runtime = "nodejs";

export function GET() {
  return NextResponse.json(queries.segStats());
}
