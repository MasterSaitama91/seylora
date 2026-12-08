import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|monitor/i;

/** Counts a listing view (one per browser session, sent by ViewBeacon). Staff and the stone's own supplier are not counted. */
export async function POST(req: Request) {
  try {
    if (BOT.test(req.headers.get("user-agent") ?? "")) return NextResponse.json({ ok: true, skipped: "bot" });
    const body = (await req.json().catch(() => ({}))) as { id?: unknown };
    const publicId = typeof body.id === "string" ? body.id.slice(0, 64) : "";
    if (!publicId) return NextResponse.json({ ok: false }, { status: 400 });
    const gem = await db.gemstone.findUnique({ where: { publicId }, select: { id: true, supplierOrgId: true } });
    if (!gem) return NextResponse.json({ ok: false }, { status: 404 });
    const u = await getSessionUser();
    if (u && (u.role === "SUPERADMIN" || u.role === "OPS" || (u.role === "SUPPLIER" && u.orgId === gem.supplierOrgId))) return NextResponse.json({ ok: true, skipped: "internal" });
    const trade = u && u.role === "RETAILER" && u.orgStatus === "APPROVED" ? 1 : 0;
    await db.$executeRawUnsafe(
      "INSERT INTO GemstoneViewDaily (gemstoneId, viewDate, views, tradeViews) VALUES (?, UTC_DATE(), 1, ?) ON DUPLICATE KEY UPDATE views = views + 1, tradeViews = tradeViews + ?",
      gem.id,
      trade,
      trade,
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
