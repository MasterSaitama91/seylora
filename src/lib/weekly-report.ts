/**
 * Weekly email to the admin addresses (Admin > Settings > Admin alerts to): new leads and website chats
 * from the last 7 days. Sent by the worker every Monday 8:00 New York time; Admin > Settings can send it now.
 * Leads = new supplier and retailer applications + new conversations in the hello@ inbox (contact form
 * and direct email, spam and system mail excluded). Chats = website chat sessions with at least one turn.
 */
import { db } from "./db";
import { sendMail, renderEmail, siteUrl, getMailSettings, type Block } from "./email";
import { isDemoSupplierSlug } from "./sandbox";

const DAY = 86_400_000;
const LAST_KEY = "weekly_report_last";
const fmt = (d: Date) => d.toLocaleDateString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric" });
const clip = (s: string | null | undefined, n: number) => {
  const t = (s ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
};

export async function buildWeeklyReport(now = new Date()) {
  const since = new Date(now.getTime() - 7 * DAY);
  const [orgs, threads, chats, guides, holds] = await Promise.all([
    db.organization.findMany({ where: { createdAt: { gte: since }, type: { in: ["SUPPLIER", "RETAILER"] } }, orderBy: { createdAt: "desc" } }),
    db.mailThread.findMany({ where: { createdAt: { gte: since }, folder: { in: ["INBOX", "ARCHIVED"] } }, orderBy: { createdAt: "desc" }, take: 40 }),
    db.chatSession.findMany({ where: { createdAt: { gte: since }, turns: { gt: 0 } }, orderBy: { createdAt: "desc" }, include: { messages: { where: { role: "user" }, orderBy: { createdAt: "asc" }, take: 1 } } }),
    db.aiContent.count({ where: { kind: "guide", status: "PUBLISHED", publishedAt: { gte: since } } }),
    db.availabilityHold.count({ where: { createdAt: { gte: since } } }).catch(() => 0),
  ]);
  const apps = orgs.filter((o) => !isDemoSupplierSlug(o.slug) && !/sandbox|example\.com/i.test(`${o.name} ${o.contactEmail ?? ""}`));
  const suppliers = apps.filter((o) => o.type === "SUPPLIER");
  const retailers = apps.filter((o) => o.type === "RETAILER");
  const awaitingReply = threads.filter((t) => t.lastDir === "IN");
  const withEmail = chats.filter((c) => c.email);
  const leads = apps.length + threads.length;
  const range = `${fmt(since)} to ${fmt(now)}`;

  const blocks: Block[] = [
    { rows: [["New leads", String(leads)], ["Supplier applications", String(suppliers.length)], ["Retailer applications", String(retailers.length)], ["New inbox conversations", `${threads.length} (${awaitingReply.length} waiting for a reply)`], ["Website chats", `${chats.length} (${withEmail.length} left an email, ${chats.filter((c) => c.handedOff).length} handed to a person)`], ["Reservations", String(holds)], ["Guides published", String(guides)]] },
  ];
  if (apps.length) {
    blocks.push({ p: "Applications" });
    blocks.push({ rows: apps.slice(0, 20).map((o) => [`${o.type === "SUPPLIER" ? "Supplier" : "Retailer"} · ${fmt(o.createdAt)}`, `${o.name}${o.country ? ", " + o.country : ""} · ${o.contactName ?? ""} ${o.contactEmail ?? ""} · ${o.status.toLowerCase()}`]) });
  }
  if (threads.length) {
    blocks.push({ p: "Inbox (contact form and email)" });
    blocks.push({ rows: threads.slice(0, 20).map((t) => [`${fmt(t.createdAt)}${t.lastDir === "IN" ? " · needs reply" : " · replied"}`, `${t.contactName ? t.contactName + " " : ""}<${t.contactEmail}> · ${clip(t.subject, 70)}${t.snippet ? " · " + clip(t.snippet, 90) : ""}`]) });
  }
  if (chats.length) {
    blocks.push({ p: "Website chats" });
    blocks.push({ rows: chats.slice(0, 20).map((c) => [`${fmt(c.createdAt)} · ${c.turns} turns${c.lang ? " · " + c.lang : ""}`, `${c.email ? c.email + " · " : ""}${clip(c.messages[0]?.content, 110) || "(no question)"}${c.page ? " · on " + clip(c.page, 40) : ""}`]) });
  }
  if (!leads && !chats.length) blocks.push({ note: "No new leads or chats this week." });

  const { html, text } = renderEmail({
    preheader: `${leads} new leads and ${chats.length} chats, ${range}`,
    title: "Your weekly Seylora update",
    intro: `New leads and website chats for ${range}.`,
    blocks,
    cta: { label: "Open the inbox", url: siteUrl("/admin/inbox") },
    footer: "Sent every Monday to the admin alert addresses in Admin > Settings.",
  });
  return { subject: `Seylora weekly: ${leads} new leads, ${chats.length} chats (${range})`, html, text, leads, chats: chats.length };
}

/** Send now (manual) or when due (worker). Due = Monday 8:00 New York and not sent in the last 6 days. */
export async function sendWeeklyReport(opts: { force?: boolean; to?: string[] } = {}) {
  const now = new Date();
  if (!opts.force) {
    const last = await db.platformSetting.findUnique({ where: { key: LAST_KEY } });
    if (last && now.getTime() - new Date(String(last.value)).getTime() < 6 * DAY) return { sent: false, reason: "already sent this week" };
  }
  const r = await buildWeeklyReport(now);
  const to = opts.to?.length ? opts.to : (await getMailSettings()).adminTo;
  const res = await sendMail({ to, subject: r.subject, html: r.html, text: r.text, tag: "weekly-report" });
  if (res.ok && !opts.to?.length) await db.platformSetting.upsert({ where: { key: LAST_KEY }, create: { key: LAST_KEY, value: now.toISOString() }, update: { value: now.toISOString() } });
  return { sent: res.ok, reason: res.ok ? `sent to ${to.join(", ")}` : res.skipped ? "email not configured (add the Postmark token in Settings)" : res.error ?? "send failed", leads: r.leads, chats: r.chats };
}
