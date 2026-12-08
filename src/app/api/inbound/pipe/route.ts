import { NextResponse, type NextRequest } from "next/server";
import { createHash, timingSafeEqual } from "crypto";
import { simpleParser, type AddressObject } from "mailparser";
import { storeInbound, type Addr } from "@/lib/mailbox";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Inbound mail for hello@ (POST from bin/mail-in.cjs on the same server).
 * Only direct localhost calls with the shared MAIL_PIPE_SECRET are accepted. Next sets X-Forwarded-For to the
 * socket address; behind Apache the last hop is the real client, so anything not from loopback is refused.
 * 200 = filed, 4xx = never retry, 5xx = Exim retries later.
 */
function allowed(req: NextRequest) {
  const hops = (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const last = hops[hops.length - 1] ?? "";
  if (last && !/^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(last)) return false;
  const want = process.env.MAIL_PIPE_SECRET ?? "";
  const got = req.headers.get("x-mail-pipe-secret") ?? "";
  if (want.length < 24 || got.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

function addrs(a: AddressObject | AddressObject[] | undefined): Addr[] {
  const list = a ? (Array.isArray(a) ? a : [a]) : [];
  return list
    .flatMap((x) => x.value ?? [])
    .map((v) => ({ email: (v.address ?? "").trim().toLowerCase(), name: (v.name ?? "").trim() }))
    .filter((v) => v.email);
}

export async function POST(req: NextRequest) {
  if (!allowed(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const raw = Buffer.from(await req.arrayBuffer());
  if (!raw.length) return NextResponse.json({ ok: true, empty: true });
  if (raw.length > 40 * 1024 * 1024) return NextResponse.json({ error: "message too large" }, { status: 413 });
  try {
    const m = await simpleParser(raw, { skipImageLinks: true, skipTextLinks: true });
    const header = (k: string) => {
      const h = (m.headerLines ?? []).find((x) => x.key === k);
      return h ? String(h.line).replace(/^[^:]*:\s*/, "").replace(/\r?\n[ \t]+/g, " ").trim() : "";
    };
    const result = await storeInbound({
      externalId: "pipe-" + createHash("sha256").update(raw).digest("hex").slice(0, 40),
      from: addrs(m.from)[0] ?? { email: "", name: "" },
      to: addrs(m.to),
      cc: addrs(m.cc),
      subject: m.subject ?? "",
      date: m.date ?? null,
      messageId: m.messageId ?? "",
      inReplyTo: m.inReplyTo ?? "",
      references: Array.isArray(m.references) ? m.references : m.references ? [m.references] : [],
      text: m.text ?? "",
      html: typeof m.html === "string" ? m.html : "",
      spamStatus: header("x-spam-status"),
      spamReport: header("x-spam-report"),
      spamScore: header("x-spam-score"),
      attachments: (m.attachments ?? []).map((a) => ({ filename: a.filename ?? "attachment", contentType: a.contentType, content: a.content, cid: a.cid ?? "" })),
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    console.error("[inbox] inbound failed", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
