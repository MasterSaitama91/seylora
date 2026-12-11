"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireSuperAdmin, audit } from "@/lib/auth";
import { MAIL_KEYS, TOKEN_RE, getMailSettings, sendMail, renderEmail, siteUrl } from "@/lib/email";

export type MailFormState = { ok?: boolean; error?: string; message?: string };

const emailList = z.string().trim().max(500).refine((v) => v.split(/[,;\s]+/).filter(Boolean).every((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)), "Enter one or more valid email addresses, separated by commas");

const schema = z.object({
  token: z.string().trim().max(80).optional(),
  clearToken: z.string().optional(),
  from: z.string().trim().min(5, "Enter a From address").max(160).refine((v) => /<?[^@\s<]+@[^@\s>]+\.[^@\s>]+>?$/.test(v), "Use an address like Seylora <notifications@seyloragems.com>"),
  adminTo: emailList,
  replyTo: z.string().trim().max(160).optional(),
  stream: z.string().trim().min(1).max(60).regex(/^[a-z0-9-_]+$/i, "Letters, numbers and dashes only"),
});

async function put(key: string, value: string) {
  await db.platformSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
}

export async function saveMailSettings(_: MailFormState, fd: FormData): Promise<MailFormState> {
  const u = await requireSuperAdmin();
  const p = schema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const d = p.data;
  if (d.token && !TOKEN_RE.test(d.token)) return { error: "That does not look like a Postmark server token (it is a UUID, found under Servers, your server, API Tokens)." };
  if (d.token) await put(MAIL_KEYS.token, d.token);
  else if (d.clearToken === "1") await db.platformSetting.deleteMany({ where: { key: MAIL_KEYS.token } });
  await put(MAIL_KEYS.from, d.from);
  await put(MAIL_KEYS.adminTo, d.adminTo);
  await put(MAIL_KEYS.replyTo, d.replyTo ?? "");
  await put(MAIL_KEYS.stream, d.stream);
  await audit("settings.mail", { actorId: u.id, targetType: "PlatformSetting", targetId: "mail", meta: { tokenChanged: !!d.token, tokenCleared: d.clearToken === "1", from: d.from, adminTo: d.adminTo, stream: d.stream } });
  revalidatePath("/admin/settings");
  return { ok: true, message: d.token ? "Saved. The new Postmark token is stored server side." : "Saved." };
}

export async function sendTestEmail(): Promise<MailFormState> {
  const u = await requireSuperAdmin();
  const me = await db.user.findUnique({ where: { id: u.id } });
  const s = await getMailSettings();
  const to = Array.from(new Set([me?.email ?? "", ...s.adminTo].filter(Boolean)));
  const m = renderEmail({
    title: "Postmark is connected",
    intro: "This is a test from the " + "Seylora admin. If you can read it, transactional email (applications, approvals, reservations, orders and password resets) is working.",
    blocks: [{ rows: [["From", s.from], ["Message stream", s.stream], ["Admin alerts go to", s.adminTo.join(", ")]] }],
    cta: { label: "Open settings", url: siteUrl("/admin/settings") },
  });
  const r = await sendMail({ to, subject: "Test email from Seylora", html: m.html, text: m.text, tag: "test" });
  revalidatePath("/admin/settings");
  if (r.ok) return { ok: true, message: "Test email sent to " + to.join(", ") + "." };
  return { error: r.skipped ? "Not sent: " + (r.error ?? "email is not configured") + "." : "Postmark said: " + r.error };
}

export async function sendWeeklyReportNow(): Promise<MailFormState> {
  const u = await requireSuperAdmin();
  const { sendWeeklyReport } = await import("@/lib/weekly-report");
  const r = await sendWeeklyReport({ force: true });
  await audit("report.weekly.manual", { actorId: u.id, targetType: "Email", targetId: "weekly-report", meta: r });
  return r.sent ? { ok: true, message: `Weekly update ${r.reason} (${r.leads} leads, ${r.chats} chats).` } : { error: "Not sent: " + r.reason };
}
