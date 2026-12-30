import { NextResponse, type NextRequest } from "next/server";

import { lookup } from "@/lib/explorer/api";

export const dynamic = "force-dynamic";

/** GET ?q=id&q=id. Returns one result per id, in order. */
export async function GET(req: NextRequest) {
  const ids = req.nextUrl.searchParams.getAll("q").slice(0, 5).map((q) => q.slice(0, 256));
  const now = Date.now();
  return NextResponse.json(await Promise.all(ids.map((id) => lookup(id, now))));
}
