import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { viewerCsp, viewerHtml } from "@/lib/mailbox";

export const dynamic = "force-dynamic";

/** Sandboxed HTML view of one inbound email (admins only, no scripts, remote images only on request). */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const u = await getSessionUser();
  if (!u || (u.role !== "SUPERADMIN" && u.role !== "OPS")) return new NextResponse("Not found", { status: 404 });
  const m = await db.mailMessage.findUnique({ where: { id: params.id }, select: { htmlBody: true, textBody: true, attachments: true } });
  if (!m) return new NextResponse("Not found", { status: 404 });
  const remote = req.nextUrl.searchParams.get("images") === "1";
  const html = await viewerHtml(m, remote);
  return new NextResponse(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": viewerCsp(remote),
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}
