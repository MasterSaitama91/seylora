import { NextResponse, type NextRequest } from "next/server";
import { readFile } from "fs/promises";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { attachmentPath, attachmentsOf } from "@/lib/mailbox";

export const dynamic = "force-dynamic";

/** Download one email attachment (admins only; files live outside the docroot). */
export async function GET(_req: NextRequest, { params }: { params: { id: string; idx: string } }) {
  const u = await getSessionUser();
  if (!u || (u.role !== "SUPERADMIN" && u.role !== "OPS")) return new NextResponse("Not found", { status: 404 });
  const m = await db.mailMessage.findUnique({ where: { id: params.id }, select: { attachments: true } });
  const a = m ? attachmentsOf(m.attachments)[Number.parseInt(params.idx, 10)] : undefined;
  const p = a ? attachmentPath(a.file) : null;
  if (!a || !p) return new NextResponse("Not found", { status: 404 });
  try {
    const body = await readFile(p);
    return new NextResponse(body, {
      headers: {
        "content-type": a.type || "application/octet-stream",
        "content-length": String(body.length),
        "content-disposition": 'attachment; filename="' + a.name.replace(/["\\\r\n]/g, "") + '"',
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
