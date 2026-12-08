import { NextResponse, type NextRequest } from "next/server";
import { searchSite } from "@/lib/search";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Public site search for the header palette. Returns listing basics only, never prices. */
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2) return NextResponse.json({ query: q, labels: [], stones: [], total: 0, catalog: null, pages: [] });
  try {
    const res = await searchSite(q);
    return NextResponse.json(res, { headers: { "cache-control": "public, max-age=30" } });
  } catch (e) {
    console.error("[search]", e);
    return NextResponse.json({ error: "search failed" }, { status: 500 });
  }
}
