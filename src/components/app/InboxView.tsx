import Link from "next/link";
import type { MailFolder, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fmtDate } from "@/lib/catalog";
import { getMailSettings } from "@/lib/email";
import { addrsOf, attachmentsOf, getSignature, inboxAddress } from "@/lib/mailbox";
import { brand } from "@/config/brand";
import { threadAction } from "@/app/actions/inbox";
import { FolderSelect, MessageFrame, ReplyForm, SignatureForm } from "./InboxClient";

const FOLDERS: [string, string][] = [
  ["inbox", "Inbox"],
  ["sent", "Sent"],
  ["system", "Notifications"],
  ["archived", "Archived"],
  ["spam", "Spam"],
  ["trash", "Trash"],
];

export function folderKey(v: string | undefined) {
  return FOLDERS.some((f) => f[0] === v) ? (v as string) : "inbox";
}

function shortDate(d: Date) {
  const sameDay = d.toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10);
  return sameDay ? d.toISOString().slice(11, 16) : d.toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
}

function size(n: number) {
  return n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
}

function OrgChip({ org }: { org: { id: string; name: string; type: string; status: string } }) {
  const href = org.type === "SUPPLIER" ? "/admin/inventory?supplier=" + org.id : "/admin/retailers";
  const tone = org.status === "APPROVED" ? "status-ok" : org.status === "APPLICANT" ? "status-warn" : "status-neutral";
  return (
    <Link href={href} className={tone + " whitespace-nowrap"} title={"Open " + org.type.toLowerCase()}>
      {org.type === "SUPPLIER" ? "Supplier" : "Retailer"} · {org.name}
    </Link>
  );
}

const btn = "btn-quiet btn-sm";

export async function InboxView({ folder, q, threadId, sent, err }: { folder: string; q: string; threadId?: string; sent?: boolean; err?: string }) {
  await requireAdmin();
  const key = folderKey(folder);
  const scope: Prisma.MailThreadWhereInput = key === "sent" ? { messages: { some: { direction: "OUT" } } } : { folder: key.toUpperCase() as MailFolder };
  const search: Prisma.MailThreadWhereInput = q
    ? { OR: [{ subject: { contains: q } }, { contactEmail: { contains: q } }, { contactName: { contains: q } }, { snippet: { contains: q } }] }
    : {};
  const [threads, groups, sentCount, settings, thread, signature] = await Promise.all([
    db.mailThread.findMany({ where: { AND: [scope, search] }, orderBy: { lastAt: "desc" }, take: 200, include: { org: { select: { id: true, name: true, type: true, status: true } } } }),
    db.mailThread.groupBy({ by: ["folder"], _count: { _all: true }, _sum: { unread: true } }),
    db.mailThread.count({ where: { messages: { some: { direction: "OUT" } } } }),
    getMailSettings(),
    threadId
      ? db.mailThread.findUnique({ where: { id: threadId }, include: { org: { select: { id: true, name: true, type: true, status: true } }, messages: { orderBy: { createdAt: "asc" } } } })
      : Promise.resolve(null),
    getSignature(),
  ]);
  const inbox = inboxAddress(settings);
  const fromLabel = brand.name + " <" + inbox + ">";
  const g = new Map(groups.map((x) => [x.folder as string, { n: x._count._all, u: x._sum.unread ?? 0 }]));
  const options = FOLDERS.map(([v, label]) => {
    if (v === "sent") return { value: v, label: label + " (" + sentCount + ")" };
    const c = g.get(v.toUpperCase()) ?? { n: 0, u: 0 };
    return { value: v, label: label + " (" + (v === "inbox" ? c.u : c.n) + ")" };
  });
  const senderIds = Array.from(new Set((thread?.messages ?? []).map((m) => m.sentById).filter((x): x is string => !!x)));
  const senders = senderIds.length ? await db.user.findMany({ where: { id: { in: senderIds } }, select: { id: true, name: true } }) : [];
  const senderName = new Map(senders.map((s) => [s.id, s.name]));
  const qs = (extra = "") => "?folder=" + key + (q ? "&q=" + encodeURIComponent(q) : "") + extra;

  return (
    <div className="grid gap-6 xl:grid-cols-[400px_minmax(0,1fr)] items-start">
      <section className="panel overflow-hidden xl:sticky xl:top-[96px]">
        <div className="p-4 grid gap-3 border-b border-white/[0.08]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="kicker">Inbox</p>
              <p className="mt-1 text-[13px] text-white/80 truncate">{inbox}</p>
            </div>
            <Link href="/admin/inbox/compose" className="btn-primary btn-sm whitespace-nowrap">New email</Link>
          </div>
          <div className="flex items-center gap-2">
            <FolderSelect value={key} options={options} />
          </div>
          <form method="get" action="/admin/inbox">
            <input type="hidden" name="folder" value={key} />
            <input name="q" defaultValue={q} className="field" placeholder="Search name, email, subject" aria-label="Search the inbox" />
          </form>
        </div>
        {threads.length === 0 ? (
          <p className="p-6 text-[14px] text-slate">{q ? "Nothing matches that search." : "Nothing here yet."}</p>
        ) : (
          <ul className="max-h-[calc(100vh-330px)] min-h-[200px] overflow-y-auto divide-y divide-white/[0.06]">
            {threads.map((t) => {
              const active = t.id === thread?.id;
              return (
                <li key={t.id}>
                  <Link
                    href={"/admin/inbox/" + t.id + qs()}
                    aria-current={active ? "true" : undefined}
                    className={"relative block px-4 py-3.5 transition-colors " + (active ? "bg-white/[0.08]" : "hover:bg-white/[0.04]")}
                  >
                    {active && <span aria-hidden className="absolute left-0 top-3 bottom-3 w-[3px] rounded-full bg-[linear-gradient(180deg,#f2d99f,#d4af37)]" />}
                    <div className="flex items-center justify-between gap-3">
                      <span className={"flex items-center gap-2 min-w-0 text-[14px] " + (t.unread ? "text-white font-semibold" : "text-white/80")}>
                        {t.unread > 0 && <span aria-label="Unread" className="h-2 w-2 flex-none rounded-full bg-[#d4af37] shadow-[0_0_8px_rgba(212,175,55,0.8)]" />}
                        <span className="truncate">{t.contactName || t.contactEmail}</span>
                      </span>
                      <span className="tnum text-[12px] text-slate whitespace-nowrap">{shortDate(t.lastAt)}</span>
                    </div>
                    <div className={"mt-0.5 truncate text-[13px] " + (t.unread ? "text-white" : "text-white/75")}>
                      {t.lastDir === "OUT" && <span className="text-slate">You: </span>}
                      {t.subject}
                    </div>
                    <div className="mt-0.5 truncate text-[12px] text-slate">{t.snippet}</div>
                    {t.org && (
                      <div className="mt-1.5 text-[11px] text-goldl/80 truncate">
                        {t.org.type === "SUPPLIER" ? "Supplier" : "Retailer"} · {t.org.name}
                      </div>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {thread ? (
        <section className="panel overflow-hidden min-w-0">
          <div className="px-6 py-5 border-b border-white/[0.08]">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="min-w-0">
                <p className="kicker">{FOLDERS.find((f) => f[0] === thread.folder.toLowerCase())?.[1] ?? "Inbox"} · {thread.msgCount} message{thread.msgCount === 1 ? "" : "s"}</p>
                <h2 className="mt-2 font-display text-[26px] leading-tight text-white break-words">{thread.subject}</h2>
                <div className="mt-2 flex items-center gap-2 flex-wrap text-[13px] text-slate">
                  <span className="text-white/85">{thread.contactName ? thread.contactName + " · " : ""}{thread.contactEmail}</span>
                  {thread.org && <OrgChip org={thread.org} />}
                </div>
              </div>
              <form action={threadAction} className="flex items-center gap-2 flex-wrap">
                <input type="hidden" name="id" value={thread.id} />
                <input type="hidden" name="folder" value={key} />
                {thread.folder !== "INBOX" && <button name="action" value="inbox" className={btn}>{thread.folder === "SPAM" ? "Not spam" : "Move to inbox"}</button>}
                {(thread.folder === "INBOX" || thread.folder === "SYSTEM") && <button name="action" value="archive" className={btn}>Archive</button>}
                {thread.folder !== "SPAM" && thread.folder !== "TRASH" && <button name="action" value="spam" className={btn}>Spam</button>}
                {thread.folder !== "TRASH" && <button name="action" value="trash" className={btn}>Trash</button>}
                <button name="action" value="unread" className={btn}>Mark unread</button>
              </form>
            </div>
            {(thread.folder === "TRASH" || thread.folder === "SPAM") && (
              <details className="mt-3">
                <summary className="cursor-pointer text-[12px] text-danger">Delete this conversation forever</summary>
                <form action={threadAction} className="mt-2 flex items-center gap-3">
                  <input type="hidden" name="id" value={thread.id} />
                  <button name="action" value="delete" className="btn-danger btn-sm">Yes, delete forever</button>
                  <span className="text-[12px] text-slate">This cannot be undone.</span>
                </form>
              </details>
            )}
            {sent && <p className="mt-4 status-ok">Sent from {fromLabel}.</p>}
            {err && <p className="mt-4 error">{err}</p>}
          </div>

          <div className="divide-y divide-white/[0.06]">
            {thread.messages.map((m) => {
              const atts = attachmentsOf(m.attachments);
              const to = addrsOf(m.toJson);
              const cc = addrsOf(m.ccJson);
              const out = m.direction === "OUT";
              return (
                <article key={m.id} className={"px-6 py-5 " + (out ? "bg-[rgba(30,91,255,0.04)]" : "")}>
                  <header className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[14px] font-medium text-white">{out ? (m.sentById ? senderName.get(m.sentById) ?? brand.name : brand.name) : m.fromName || m.fromEmail}</span>
                        <span className="text-[12px] text-slate truncate">{out ? "via " + m.fromEmail : m.fromName ? m.fromEmail : ""}</span>
                        {out && <span className="status-info">sent</span>}
                        {m.status === "failed" && <span className="status-danger">failed</span>}
                      </div>
                      <div className="mt-0.5 text-[12px] text-slate break-words">
                        to {to.map((a) => a.email).join(", ") || "(unknown)"}
                        {cc.length > 0 && " · cc " + cc.map((a) => a.email).join(", ")}
                      </div>
                    </div>
                    <time className="tnum text-[12px] text-slate whitespace-nowrap" dateTime={m.msgDate.toISOString()}>{fmtDate(m.msgDate)}</time>
                  </header>
                  <div className="mt-4">
                    {!out && m.htmlBody ? (
                      <MessageFrame id={m.id} />
                    ) : (
                      <div className="whitespace-pre-wrap break-words text-[14px] leading-relaxed text-white/85">{m.textBody}</div>
                    )}
                  </div>
                  {m.error && <p className="mt-3 text-[12px] text-danger">{m.error}</p>}
                  {atts.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {atts.map((a, i) => (
                        <li key={i}>
                          <a href={"/admin/inbox/att/" + m.id + "/" + i} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-[12px] text-white/85 hover:bg-white/[0.1]">
                            <span className="truncate max-w-[220px]">{a.name}</span>
                            <span className="text-slate tnum">{size(a.size)}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })}
          </div>

          <div className="px-6 py-6 border-t border-white/[0.08] bg-white/[0.02]">
            {settings.token ? (
              <ReplyForm threadId={thread.id} to={thread.contactEmail} from={fromLabel} />
            ) : (
              <p className="text-[14px] text-warn">Replies need Postmark. Add the server token in Settings first.</p>
            )}
          </div>
        </section>
      ) : (
        <section className="panel p-8 lg:p-10 min-w-0">
          <p className="eyebrow">Website inbox</p>
          <h2 className="mt-3 font-display text-[30px] leading-tight text-white">Select a conversation, or start a new email.</h2>
          <p className="mt-3 text-[14px] text-slate leading-relaxed max-w-[62ch]">
            Mail sent to {inbox} appears here within a few seconds, matched to the supplier or retailer account when the sender is one of ours. Replies go out from {fromLabel} through Postmark and stay in the same conversation. New mail in the Inbox also alerts {settings.adminTo.join(", ") || "the admin alert recipients"}.
          </p>
          <div className="mt-6 flex gap-3 flex-wrap">
            <Link href="/admin/inbox/compose" className="btn-primary btn-sm">New email</Link>
            <Link href="/admin/settings" className="btn-quiet btn-sm">Email settings</Link>
          </div>
          {!settings.token && <p className="mt-6 text-[14px] text-warn">Postmark is not connected, so replies cannot be sent yet.</p>}
          <div className="mt-10 pt-6 border-t border-white/[0.08] max-w-[640px]">
            <p className="font-medium text-white">Signature</p>
            <p className="mt-1 mb-3 text-[13px] text-slate">Added under every reply and new email sent from the inbox.</p>
            <SignatureForm current={signature} />
          </div>
        </section>
      )}
    </div>
  );
}
