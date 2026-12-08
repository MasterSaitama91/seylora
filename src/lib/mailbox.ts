/**
 * In-house inbox for hello@seyloragems.com (same design as the naveenrealtor.com CMS inbox).
 * In:   the cPanel forwarder "hello@seyloragems.com -> |seylora-app/bin/mail-in.sh" keeps a raw .eml copy and POSTs
 *       the message to /api/inbound/pipe on localhost (shared secret). storeInbound() files it into a conversation.
 * Out:  replies and new emails go out through the Postmark API from the inbox address, threaded with
 *       Message-ID / In-Reply-To / References so they stay in one conversation on both sides.
 * Spam: the server's SpamAssassin verdict decides, except for people we already deal with (suppliers, retailers,
 *       earlier conversations), who never go to Spam.
 * Attachments live in storage/mail (outside public/) and are served only to signed-in admins.
 */
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { randomBytes, randomUUID } from "crypto";
import type { MailFolder, Prisma } from "@prisma/client";
import { db } from "./db";
import { brand } from "../config/brand";
import { esc, getMailSettings, renderEmail, sendMail, siteUrl, type MailSettings } from "./email";

export const MAIL_ROOT = process.env.MAIL_ROOT ?? path.join(process.cwd(), "storage", "mail");
const MAX_ATTACHMENT = 20 * 1024 * 1024;
const MAX_OUTBOUND_TOTAL = 9 * 1024 * 1024;
export const SIGNATURE_KEY = "mail_signature";
export const DEFAULT_SIGNATURE = [brand.name, brand.tagline, brand.supportEmail + " | " + brand.domain.replace(/^https?:\/\//, "")].join("\n");

export type Addr = { email: string; name: string };
export type StoredAttachment = { name: string; type: string; size: number; cid: string; file: string };
export type InboundMail = {
  externalId: string;
  from: Addr;
  to: Addr[];
  cc: Addr[];
  subject: string;
  date: Date | null;
  messageId: string;
  inReplyTo: string;
  references: string[];
  text: string;
  html: string;
  spamStatus: string;
  spamReport: string;
  spamScore: string;
  attachments: { filename: string; contentType: string; content: Buffer; cid: string }[];
};
export type OutFile = { name: string; type: string; data: Buffer };

const str = (v: unknown) => (v == null ? "" : String(v));
export const addrOf = (v: unknown) => {
  const m = str(v).match(/<([^>]+)>/);
  return (m ? m[1] : str(v)).trim().toLowerCase();
};
const idList = (v: unknown): string[] => str(v).match(/<[^<>\s]+>/g) ?? [];
const SPAM_TAG = /^\s*(\*{3}\s*SPAM\s*\*{3}|\[SPAM\])\s*/i;
export const cleanSubject = (s: unknown) => str(s).replace(SPAM_TAG, "").trim();
export const normSubject = (s: unknown) =>
  cleanSubject(s)
    .replace(/^\s*((re|fw|fwd|aw|sv|tr)\s*(\[\d+\])?\s*:\s*)+/i, "")
    .trim()
    .toLowerCase();
const snippetOf = (t: unknown) => str(t).replace(/\s+/g, " ").trim().slice(0, 240);
const safeName = (n: unknown) => str(n || "file").replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "file";
const validEmail = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

// SpamAssassin rules that misfire on gemstone trade mail (prices, "investment" stones, USD amounts): their points do not count.
const IGNORE_RULES = ["KAM_INVEST", "LOTS_OF_MONEY", "MONEY_NOHTML", "US_DOLLARS_3"];
export function spamVerdict(statusHdr: string, reportHdr: string): { spam: boolean; score: number | null } {
  const status = str(statusHdr);
  if (!status.trim()) return { spam: false, score: null };
  const m = status.match(/score=(-?\d+(?:\.\d+)?)/i);
  if (!m) return { spam: /^\s*yes/i.test(status), score: null };
  const score = parseFloat(m[1]);
  const req = status.match(/required=(-?\d+(?:\.\d+)?)/i);
  const limit = Math.max(req ? parseFloat(req[1]) : 5, 5);
  let minus = 0;
  const seen = new Set<string>();
  const re = new RegExp(`(-?\\d+(?:\\.\\d+)?)\\s+(${IGNORE_RULES.join("|")})\\b`, "g");
  let r: RegExpExecArray | null;
  const report = str(reportHdr);
  while ((r = re.exec(report))) {
    if (!seen.has(r[2])) {
      seen.add(r[2]);
      minus += parseFloat(r[1]);
    }
  }
  return { spam: score - minus >= limit, score };
}

/** Plain-text reply without the quoted history ("On ... wrote:", "> ..."). */
export function stripReply(t: string) {
  const lines = str(t)
    .replace(/\r\n?/g, "\n")
    .replace(/^(On [^\n]{4,200})\n([^\n]{0,200}wrote:[ \t]*)$/gm, "$1 $2")
    .split("\n");
  const out: string[] = [];
  for (const l of lines) {
    if (/^On .{4,200}wrote:\s*$/i.test(l) || /^-{2,}\s*Original Message\s*-{2,}/i.test(l) || (/^From:\s.+/.test(l) && out.length > 2) || /^_{10,}$/.test(l)) break;
    if (/^>/.test(l)) continue;
    out.push(l);
  }
  return out.join("\n").trim();
}

export function inboxAddress(s: Pick<MailSettings, "replyTo">) {
  const a = addrOf(s.replyTo);
  return validEmail(a) ? a : brand.supportEmail;
}
const ownAddresses = (s: MailSettings) => new Set([addrOf(s.from), inboxAddress(s), addrOf(brand.supportEmail)].filter(Boolean));

async function saveFile(buf: Buffer, name: string) {
  const d = new Date();
  const rel = [String(d.getUTCFullYear()), String(d.getUTCMonth() + 1).padStart(2, "0"), randomBytes(8).toString("hex") + "-" + safeName(name)].join("/");
  const full = path.join(MAIL_ROOT, rel);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, buf);
  return rel;
}

export function attachmentPath(rel: string) {
  const root = path.resolve(MAIL_ROOT);
  const full = path.resolve(root, str(rel));
  return full.startsWith(root + path.sep) ? full : null;
}

export function attachmentsOf(v: Prisma.JsonValue | null | undefined): StoredAttachment[] {
  if (!Array.isArray(v)) return [];
  return (v as unknown as StoredAttachment[]).filter((a) => !!a && typeof a === "object" && typeof a.file === "string");
}

export function addrsOf(v: Prisma.JsonValue | null | undefined): Addr[] {
  if (!Array.isArray(v)) return [];
  return (v as unknown as Addr[]).filter((a) => !!a && typeof a === "object" && typeof a.email === "string");
}

/** Supplier or retailer organization behind an email address (account user first, then the org contact email). */
export async function orgForEmail(email: string) {
  if (!email) return null;
  const u = await db.user.findFirst({ where: { email }, include: { memberships: { include: { org: { select: { id: true, type: true } } }, take: 1 } } });
  const m = u?.memberships[0];
  if (m && m.org.type !== "PLATFORM") return m.org.id;
  const o = await db.organization.findFirst({ where: { contactEmail: email, type: { not: "PLATFORM" } }, select: { id: true } });
  return o?.id ?? null;
}

async function findThread(refs: string[], subject: string, contact: string) {
  if (refs.length) {
    const hit = await db.mailMessage.findFirst({ where: { messageId: { in: refs } }, orderBy: { createdAt: "desc" }, select: { threadId: true } });
    if (hit) return hit.threadId;
  }
  const ns = normSubject(subject);
  if (contact && ns) {
    const rows = await db.mailThread.findMany({
      where: { contactEmail: contact, folder: { not: "TRASH" }, lastAt: { gt: new Date(Date.now() - 60 * 86400_000) } },
      orderBy: { lastAt: "desc" },
      take: 20,
      select: { id: true, subject: true },
    });
    const t = rows.find((r) => normSubject(r.subject) === ns);
    if (t) return t.id;
  }
  return null;
}

/** Never Spam: a supplier/retailer, a conversation we wrote in, or someone we already talk to. */
async function trusted(email: string, threadId: string | null, orgId: string | null) {
  if (orgId) return true;
  if (threadId && (await db.mailMessage.findFirst({ where: { threadId, direction: "OUT" }, select: { id: true } }))) return true;
  if (!email) return false;
  const t = await db.mailThread.findFirst({
    where: { contactEmail: email, OR: [{ folder: { in: ["INBOX", "ARCHIVED"] } }, { messages: { some: { direction: "OUT" } } }] },
    select: { id: true },
  });
  return !!t;
}

/** Files one inbound email. Duplicates (same raw message) are ignored. */
export async function storeInbound(m: InboundMail): Promise<{ threadId: string; duplicate: boolean }> {
  const dup = await db.mailMessage.findUnique({ where: { externalId: m.externalId }, select: { threadId: true } });
  if (dup) return { threadId: dup.threadId, duplicate: true };
  const s = await getMailSettings();
  const from = addrOf(m.from.email) || "unknown@invalid";
  const fromName = str(m.from.name).slice(0, 190);
  const subject = (cleanSubject(m.subject) || "(no subject)").slice(0, 400);
  const messageId = (idList(m.messageId)[0] ?? "").slice(0, 255);
  const inReplyTo = idList(m.inReplyTo).join(" ");
  const refs = Array.from(new Set([...idList(inReplyTo), ...m.references.flatMap((r) => idList(r))])).slice(-20);
  const verdict = spamVerdict(m.spamStatus, m.spamReport);
  const headerScore = parseFloat(m.spamScore);
  const spamScore = verdict.score ?? (Number.isFinite(headerScore) ? headerScore : null);
  const isSystem = ownAddresses(s).has(from) || /^(mailer-daemon|postmaster|no-?reply|do-?not-?reply)@/i.test(from);

  const atts: StoredAttachment[] = [];
  for (const a of m.attachments) {
    if (!a.content?.length || a.content.length > MAX_ATTACHMENT) continue;
    try {
      atts.push({
        name: safeName(a.filename || "attachment"),
        type: str(a.contentType || "application/octet-stream").slice(0, 120),
        size: a.content.length,
        cid: str(a.cid).replace(/[<>]/g, ""),
        file: await saveFile(a.content, a.filename || "attachment"),
      });
    } catch (e) {
      console.error("[inbox] attachment save failed", e);
    }
  }

  let threadId = await findThread(refs, subject, from);
  const orgId = await orgForEmail(from);
  const isSpam = verdict.spam && !(await trusted(from, threadId, orgId));
  const folder: MailFolder = isSpam ? "SPAM" : isSystem ? "SYSTEM" : "INBOX";
  const text = str(m.text);
  const html = str(m.html);
  const stripped = stripReply(text);
  const snippet = snippetOf(stripped || text || html.replace(/<[^>]+>/g, " "));
  const now = new Date();

  if (!threadId) {
    const t = await db.mailThread.create({ data: { subject, contactEmail: from, contactName: fromName || null, orgId, folder, snippet, lastAt: now, lastDir: "IN" } });
    threadId = t.id;
  }
  try {
    await db.mailMessage.create({
      data: {
        threadId,
        direction: "IN",
        externalId: m.externalId,
        messageId: messageId || null,
        inReplyTo: inReplyTo || null,
        refs: refs.join(" ") || null,
        fromEmail: from,
        fromName: fromName || null,
        toJson: m.to.map((a) => ({ email: a.email, name: a.name })),
        ccJson: m.cc.map((a) => ({ email: a.email, name: a.name })),
        subject,
        textBody: text,
        htmlBody: html || null,
        strippedReply: stripped || null,
        attachments: atts.map((a) => ({ ...a })),
        spamScore,
        status: "received",
        msgDate: m.date && !Number.isNaN(m.date.getTime()) ? m.date : now,
      },
    });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { threadId, duplicate: true };
    throw e;
  }
  // A genuine new message brings an archived, trashed or spam-filed conversation back to the inbox.
  const cur = await db.mailThread.findUniqueOrThrow({ where: { id: threadId }, select: { folder: true, orgId: true } });
  const nextFolder: MailFolder = folder === "INBOX" && (cur.folder === "ARCHIVED" || cur.folder === "TRASH" || cur.folder === "SPAM") ? "INBOX" : cur.folder;
  await db.mailThread.update({
    where: { id: threadId },
    data: { unread: { increment: 1 }, msgCount: { increment: 1 }, snippet, lastAt: now, lastDir: "IN", folder: nextFolder, orgId: cur.orgId ?? orgId },
  });
  if (nextFolder === "INBOX") notifyNewMail(s, threadId, fromName || from, subject).catch(() => null);
  return { threadId, duplicate: false };
}

/** Heads-up to the admin alert recipients (never to our own domain, so it cannot loop back in). */
async function notifyNewMail(s: MailSettings, threadId: string, who: string, subject: string) {
  const own = "@" + inboxAddress(s).split("@")[1];
  const to = s.adminTo.filter((a) => !a.toLowerCase().endsWith(own));
  if (!to.length || !s.token) return;
  const m = renderEmail({
    title: "New email in the inbox",
    intro: who + " wrote to " + inboxAddress(s) + ".",
    blocks: [{ rows: [["From", who], ["Subject", subject]] }],
    cta: { label: "Open the inbox", url: siteUrl("/admin/inbox/" + threadId) },
    footer: "Admin alert from the " + brand.name + " inbox.",
  });
  await sendMail({ to, subject: ("New email from " + who + ": " + subject).slice(0, 200), html: m.html, text: m.text, tag: "inbox-alert" });
}

export async function getSignature() {
  const r = await db.platformSetting.findUnique({ where: { key: SIGNATURE_KEY } });
  return r ? str(r.value) : DEFAULT_SIGNATURE;
}

export async function setSignature(v: string) {
  const value = str(v).replace(/\r\n?/g, "\n").slice(0, 1000);
  await db.platformSetting.upsert({ where: { key: SIGNATURE_KEY }, create: { key: SIGNATURE_KEY, value }, update: { value } });
}

function textToHtml(t: string) {
  return str(t)
    .trim()
    .split(/\n{2,}/)
    .map((p) => '<p style="margin:0 0 14px">' + esc(p).replace(/\n/g, "<br>") + "</p>")
    .join("");
}

async function logOut(action: string, actorId: string, to: string[], subject: string, error?: string) {
  try {
    await db.auditEvent.create({ data: { action, actorId, targetType: "Email", targetId: "inbox", meta: { to, subject, tag: "inbox", error: error ?? null } } });
  } catch {
    /* logging never blocks a send */
  }
}

export type SendOutcome = { ok: true; threadId: string } | { ok: false; error: string };

/** Reply in a conversation (threadId) or start a new one, sent through Postmark from the inbox address. */
export async function sendFromInbox(o: { threadId?: string | null; to: string; cc?: string; subject?: string; text: string; files?: OutFile[]; userId: string }): Promise<SendOutcome> {
  const s = await getMailSettings();
  if (!s.token) return { ok: false, error: "Postmark is not connected yet. Add the server token in Settings first." };
  const list = (v?: string) => Array.from(new Set(str(v).split(/[,;\s]+/).map(addrOf).filter(validEmail)));
  const toList = list(o.to);
  const ccList = list(o.cc).filter((e) => !toList.includes(e));
  if (!toList.length) return { ok: false, error: "Add at least one valid recipient." };
  if (toList.length + ccList.length > 20) return { ok: false, error: "Up to 20 recipients per email." };
  const text = str(o.text).replace(/\r\n?/g, "\n");
  if (!text.trim()) return { ok: false, error: "Write a message first." };

  const thread = o.threadId ? await db.mailThread.findUnique({ where: { id: o.threadId } }) : null;
  if (o.threadId && !thread) return { ok: false, error: "Conversation not found." };
  const last = thread ? await db.mailMessage.findFirst({ where: { threadId: thread.id }, orderBy: { createdAt: "desc" } }) : null;
  const subj = (o.subject?.trim() || (thread ? (/^re:/i.test(thread.subject) ? thread.subject : "Re: " + thread.subject) : "(no subject)")).slice(0, 300);

  const files = (o.files ?? []).filter((f) => f.data.length > 0);
  const total = files.reduce((n, f) => n + f.data.length, 0);
  if (total > MAX_OUTBOUND_TOTAL) return { ok: false, error: "Attachments are limited to 9 MB in total per email." };

  const inbox = inboxAddress(s);
  const ourId = "<" + randomUUID() + "@" + (inbox.split("@")[1] || "seyloragems.com") + ">";
  const headers = [{ Name: "Message-ID", Value: ourId }];
  let refs: string[] = [];
  if (last) {
    refs = [...idList(last.refs), ...idList(last.messageId)].slice(-10);
    if (last.messageId) headers.push({ Name: "In-Reply-To", Value: last.messageId });
    if (refs.length) headers.push({ Name: "References", Value: refs.join(" ") });
  }
  const sig = (await getSignature()).trim();
  const quoted = last && last.direction === "IN" ? str(last.strippedReply || last.textBody).trim() : "";
  const qHead = last ? "On " + last.msgDate.toUTCString() + ", " + (last.fromName || last.fromEmail) + " wrote:" : "";
  const textBody =
    text.trim() +
    (sig ? "\n\n" + sig : "") +
    (quoted ? "\n\n" + qHead + "\n" + quoted.split("\n").map((l) => "> " + l).join("\n") : "");
  const html =
    '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;color:#111">' +
    textToHtml(text) +
    (sig ? '<div style="margin-top:18px;color:#444">' + textToHtml(sig) + "</div>" : "") +
    (quoted ? '<div style="margin-top:22px;color:#666;font-size:13px">' + esc(qHead) + '<blockquote style="margin:8px 0 0;padding-left:12px;border-left:3px solid #ddd">' + textToHtml(quoted) + "</blockquote></div>" : "") +
    "</div>";

  let pmId: string | undefined;
  try {
    const r = await fetch((process.env.POSTMARK_API_URL || "https://api.postmarkapp.com") + "/email", {
      method: "POST",
      headers: { "X-Postmark-Server-Token": s.token, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        From: brand.name + " <" + inbox + ">",
        To: toList.join(","),
        Cc: ccList.length ? ccList.join(",") : undefined,
        Subject: subj,
        HtmlBody: html,
        TextBody: textBody,
        Headers: headers,
        Attachments: files.length ? files.map((f) => ({ Name: safeName(f.name), Content: f.data.toString("base64"), ContentType: f.type || "application/octet-stream" })) : undefined,
        MessageStream: s.stream,
        TrackOpens: false,
        Tag: "inbox",
      }),
      signal: AbortSignal.timeout(30000),
    });
    const j = (await r.json().catch(() => ({}))) as { ErrorCode?: number; Message?: string; MessageID?: string };
    if (!r.ok || (j.ErrorCode && j.ErrorCode !== 0)) {
      const error = j.Message || "Postmark HTTP " + r.status;
      await logOut("email.failed", o.userId, [...toList, ...ccList], subj, error);
      return { ok: false, error: "Postmark said: " + error };
    }
    pmId = j.MessageID;
  } catch (e) {
    const error = e instanceof Error ? e.message : "Network error";
    await logOut("email.failed", o.userId, [...toList, ...ccList], subj, error);
    return { ok: false, error: "Not sent: " + error };
  }
  await logOut("email.sent", o.userId, [...toList, ...ccList], subj);

  const stored: StoredAttachment[] = [];
  for (const f of files) stored.push({ name: safeName(f.name), type: f.type || "application/octet-stream", size: f.data.length, cid: "", file: await saveFile(f.data, f.name) });
  const now = new Date();
  let threadId = thread?.id;
  if (!threadId) {
    const orgId = await orgForEmail(toList[0]);
    const t = await db.mailThread.create({ data: { subject: subj.slice(0, 400), contactEmail: toList[0], orgId, folder: "INBOX", snippet: snippetOf(text), lastAt: now, lastDir: "OUT" } });
    threadId = t.id;
  }
  await db.mailMessage.create({
    data: {
      threadId,
      direction: "OUT",
      externalId: pmId ? "pm-" + pmId : null,
      messageId: ourId,
      inReplyTo: last?.messageId ?? null,
      refs: refs.join(" ") || null,
      fromEmail: inbox,
      fromName: brand.name,
      toJson: toList.map((e) => ({ email: e, name: "" })),
      ccJson: ccList.map((e) => ({ email: e, name: "" })),
      subject: subj.slice(0, 400),
      textBody,
      htmlBody: html,
      attachments: stored.map((a) => ({ ...a })),
      status: "sent",
      sentById: o.userId,
      msgDate: now,
    },
  });
  const revive = thread && (thread.folder === "TRASH" || thread.folder === "SPAM");
  await db.mailThread.update({
    where: { id: threadId },
    data: { msgCount: { increment: 1 }, lastAt: now, lastDir: "OUT", snippet: snippetOf(text), unread: 0, ...(revive ? { folder: "INBOX" as MailFolder } : {}) },
  });
  return { ok: true, threadId };
}

export const viewerCsp = (remote: boolean) =>
  remote ? "default-src 'none'; img-src * data:; style-src 'unsafe-inline' *; font-src * data:" : "default-src 'none'; img-src data:; style-src 'unsafe-inline'";

function sanitize(h: string) {
  return h
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<(iframe|object|embed|form)[\s\S]*?(<\/\1>|\/?>)/gi, "")
    .replace(/<(meta|base|link)\b[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, "$1=$2#$2");
}

/** Inbound HTML for the sandboxed viewer: inline cid: images become data: URIs; remote images only when asked. */
export async function viewerHtml(m: { htmlBody: string | null; textBody: string | null; attachments: Prisma.JsonValue | null }, allowRemote: boolean) {
  let html = m.htmlBody ? sanitize(m.htmlBody) : '<pre style="white-space:pre-wrap;font:14px/1.55 Arial,Helvetica,sans-serif;margin:0">' + esc(m.textBody ?? "") + "</pre>";
  const inline = new Map<string, string>();
  for (const a of attachmentsOf(m.attachments)) {
    if (!a.cid || a.size > 3 * 1024 * 1024 || !/^image\//.test(a.type)) continue;
    const p = attachmentPath(a.file);
    if (!p) continue;
    try {
      inline.set(a.cid, "data:" + a.type + ";base64," + (await readFile(p)).toString("base64"));
    } catch {
      /* file missing */
    }
  }
  if (inline.size) html = html.replace(/(["'(])cid:([^"')\s]+)/gi, (all: string, pre: string, cid: string) => (inline.has(cid) ? pre + inline.get(cid) : all));
  return (
    '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
    viewerCsp(allowRemote) +
    '"><base target="_blank"><style>html,body{background:#fff}body{margin:0;padding:16px 18px;font:14px/1.55 Arial,Helvetica,sans-serif;color:#111;word-wrap:break-word}img{max-width:100%;height:auto}blockquote{margin-left:0;padding-left:12px;border-left:3px solid #ddd;color:#555}a{color:#1e5bff}</style></head><body>' +
    html +
    "</body></html>"
  );
}

export async function unreadCount() {
  const r = await db.mailThread.aggregate({ where: { folder: "INBOX" }, _sum: { unread: true } });
  return r._sum.unread ?? 0;
}
