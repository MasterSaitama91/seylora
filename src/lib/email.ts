/**
 * Transactional email over the Postmark HTTP API (never SMTP), same pattern as naveenrealtor.com.
 * The server token is entered by a SuperAdmin in /admin/settings and kept server side in PlatformSetting;
 * POSTMARK_SERVER_TOKEN in the environment works as a fallback. Email never blocks a business action:
 * every send is logged to the audit trail as email.sent / email.failed / email.skipped.
 */
import { db } from "./db";
import { brand } from "../config/brand";

export const MAIL_KEYS = {
  token: "postmark_server_token",
  from: "mail_from",
  adminTo: "mail_admin_to",
  replyTo: "mail_reply_to",
  stream: "postmark_stream",
} as const;

export const TOKEN_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type MailSettings = { token: string; from: string; adminTo: string[]; replyTo: string; stream: string };

const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));

export async function getMailSettings(): Promise<MailSettings> {
  const rows = await db.platformSetting.findMany({ where: { key: { in: Object.values(MAIL_KEYS) } } });
  const m = new Map(rows.map((r) => [r.key, str(r.value)]));
  const admin = m.get(MAIL_KEYS.adminTo) || process.env.MAIL_ADMIN_TO || "washjith@gmail.com";
  return {
    token: m.get(MAIL_KEYS.token) || process.env.POSTMARK_SERVER_TOKEN || "",
    from: m.get(MAIL_KEYS.from) || process.env.MAIL_FROM || brand.name + " <notifications@seyloragems.com>",
    adminTo: admin.split(/[,;\s]+/).map((s) => s.trim()).filter(Boolean),
    replyTo: m.get(MAIL_KEYS.replyTo) || brand.supportEmail,
    stream: m.get(MAIL_KEYS.stream) || "outbound",
  };
}

export type SendResult = { ok: boolean; skipped?: boolean; error?: string; messageId?: string };

export async function sendMail(opts: { to: string | string[]; subject: string; html: string; text: string; tag?: string; replyTo?: string }): Promise<SendResult> {
  const recipients = Array.from(new Set((Array.isArray(opts.to) ? opts.to : [opts.to]).map((s) => (s || "").trim().toLowerCase()).filter((s) => /.+@.+\..+/.test(s))));
  if (!recipients.length) return { ok: false, skipped: true, error: "No valid recipient" };
  let s: MailSettings;
  try {
    s = await getMailSettings();
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not load mail settings" };
  }
  if (!s.token) {
    await logMail("email.skipped", recipients, opts, "Postmark server token not set");
    return { ok: false, skipped: true, error: "Postmark server token not set" };
  }
  try {
    const r = await fetch((process.env.POSTMARK_API_URL || "https://api.postmarkapp.com") + "/email", {
      method: "POST",
      headers: { "X-Postmark-Server-Token": s.token, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        From: s.from,
        To: recipients.join(","),
        ReplyTo: opts.replyTo || s.replyTo || undefined,
        Subject: opts.subject,
        HtmlBody: opts.html,
        TextBody: opts.text,
        Tag: opts.tag,
        MessageStream: s.stream,
        TrackOpens: false,
      }),
      signal: AbortSignal.timeout(15000),
    });
    const j = (await r.json().catch(() => ({}))) as { ErrorCode?: number; Message?: string; MessageID?: string };
    if (!r.ok || (j.ErrorCode && j.ErrorCode !== 0)) {
      const error = j.Message || "Postmark HTTP " + r.status;
      await logMail("email.failed", recipients, opts, error);
      return { ok: false, error };
    }
    await logMail("email.sent", recipients, opts, undefined, j.MessageID);
    return { ok: true, messageId: j.MessageID };
  } catch (e) {
    const error = e instanceof Error ? e.message : "Network error";
    await logMail("email.failed", recipients, opts, error);
    return { ok: false, error };
  }
}

async function logMail(action: string, to: string[], opts: { subject: string; tag?: string }, error?: string, messageId?: string) {
  try {
    await db.auditEvent.create({ data: { action, targetType: "Email", targetId: opts.tag ?? null, meta: { to, subject: opts.subject, tag: opts.tag ?? null, error: error ?? null, messageId: messageId ?? null } } });
  } catch {
    /* logging must never break a send */
  }
}

/* ---------- Branded templates (light body for inbox readability, navy + gold header) ---------- */

export const esc = (v: unknown) => str(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const siteUrl = (path = "/") => brand.domain.replace(/\/$/, "") + path;

export type Block = { p?: string; rows?: [string, string][]; note?: string };

export function renderEmail(o: { preheader?: string; title: string; intro: string; blocks?: Block[]; cta?: { label: string; url: string }; footer?: string }): { html: string; text: string } {
  const blocks = o.blocks ?? [];
  const body = blocks
    .map((b) => {
      if (b.rows) {
        return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;border:1px solid #e6e2d6;border-radius:12px;border-collapse:separate;overflow:hidden">' +
          b.rows.map(([k, v], i) => '<tr><td style="padding:11px 16px;font:13px/1.4 Arial,sans-serif;color:#6b7280;width:38%;' + (i ? "border-top:1px solid #efece3;" : "") + '">' + esc(k) + '</td><td style="padding:11px 16px;font:600 14px/1.4 Arial,sans-serif;color:#0a2540;' + (i ? "border-top:1px solid #efece3;" : "") + '">' + esc(v) + "</td></tr>").join("") +
          "</table>";
      }
      if (b.note) return '<p style="margin:16px 0;padding:14px 16px;background:#faf6ea;border-left:3px solid #d4af37;border-radius:8px;font:14px/1.6 Arial,sans-serif;color:#3d3a30">' + esc(b.note) + "</p>";
      return '<p style="margin:0 0 14px;font:15px/1.65 Arial,sans-serif;color:#2b3440">' + esc(b.p) + "</p>";
    })
    .join("");
  const cta = o.cta
    ? '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 8px"><tr><td style="border-radius:999px;background:#d4af37;background-image:linear-gradient(135deg,#f6e3ad,#d4af37 55%,#b8902a)"><a href="' + esc(o.cta.url) + '" style="display:inline-block;padding:14px 28px;font:700 12px/1 Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#0b1020;text-decoration:none">' + esc(o.cta.label) + "</a></td></tr></table>"
    : "";
  const html =
    '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(o.title) + "</title></head>" +
    '<body style="margin:0;padding:0;background:#eef0f4">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' + esc(o.preheader ?? o.intro) + "</div>" +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0f4;padding:28px 12px"><tr><td align="center">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e3e6ec">' +
    '<tr><td style="background:#060a13;background-image:linear-gradient(120deg,#060a13,#0a2540);padding:26px 32px">' +
    '<div style="font:600 20px/1 Georgia,serif;letter-spacing:6px;text-transform:uppercase;color:#ffffff">' + esc(brand.name) + "</div>" +
    '<div style="margin-top:8px;font:600 10px/1 Arial,sans-serif;letter-spacing:3px;text-transform:uppercase;color:#f2d99f">' + esc(brand.tagline) + "</div>" +
    "</td></tr>" +
    '<tr><td style="height:3px;background:#d4af37;background-image:linear-gradient(90deg,#1e5bff,#d4af37)"></td></tr>' +
    '<tr><td style="padding:32px 32px 28px">' +
    '<h1 style="margin:0 0 14px;font:500 27px/1.2 Georgia,serif;color:#0a2540">' + esc(o.title) + "</h1>" +
    '<p style="margin:0 0 16px;font:15px/1.65 Arial,sans-serif;color:#2b3440">' + esc(o.intro) + "</p>" +
    body + cta +
    "</td></tr>" +
    '<tr><td style="padding:20px 32px;background:#f7f6f2;border-top:1px solid #ece9df;font:12px/1.6 Arial,sans-serif;color:#7a7f88">' +
    esc(o.footer ?? "You are receiving this because of your account on " + brand.name + ".") + "<br>" +
    '<a href="' + esc(siteUrl("/")) + '" style="color:#0a2540">' + esc(brand.domain.replace(/^https?:\/\//, "")) + "</a> · " + esc(brand.supportEmail) +
    "</td></tr></table></td></tr></table></body></html>";

  const lines: string[] = [o.title, "", o.intro, ""];
  for (const b of blocks) {
    if (b.rows) for (const [k, v] of b.rows) lines.push(k + ": " + v);
    else if (b.note) lines.push("Note: " + b.note);
    else if (b.p) lines.push(b.p);
    lines.push("");
  }
  if (o.cta) lines.push(o.cta.label + ": " + o.cta.url, "");
  lines.push("-- ", brand.name + " · " + brand.tagline, siteUrl("/"));
  return { html, text: lines.join("\n") };
}
