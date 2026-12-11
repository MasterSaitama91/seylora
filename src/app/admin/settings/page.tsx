import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth";
import { getMailSettings } from "@/lib/email";
import { fmtDate } from "@/lib/catalog";
import { MailSettingsForm, TestEmailButton, WeeklyReportButton } from "@/components/app/MailSettingsForm";
import { AiSettingsPanel } from "@/components/app/AiSettingsPanel";

export const dynamic = "force-dynamic";

export default async function Page() {
  await requireSuperAdmin();
  const s = await getMailSettings();
  const tokenHint = s.token ? "ending " + s.token.slice(-4) : null;
  const log = await db.auditEvent.findMany({ where: { action: { startsWith: "email." } }, orderBy: { createdAt: "desc" }, take: 25 });
  const sent = log.filter((e) => e.action === "email.sent").length;
  return (
    <div className="grid gap-6">
    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr] items-start">
      <section className="panel p-6 lg:p-8">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="eyebrow">Email</p>
            <h2 className="mt-3 font-display text-[32px] leading-tight text-white">Postmark transactional email</h2>
          </div>
          <span className={s.token ? "status-ok" : "status-warn"}>{s.token ? "Connected" : "Token not set"}</span>
        </div>
        <p className="mt-3 text-[14px] text-slate leading-relaxed max-w-[62ch]">Application receipts, supplier and retailer approvals, reservation requests and confirmations, orders, admin alerts and password resets all go out through Postmark. Paste the Server API token from Postmark (Servers, Seylora, API Tokens). It is stored server side and never shown again.</p>
        <MailSettingsForm current={{ from: s.from, adminTo: s.adminTo.join(", "), replyTo: s.replyTo, stream: s.stream, tokenHint }} />
        <div className="mt-8 pt-6 border-t border-white/[0.08] flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="font-medium text-white">Send a test email</p>
            <p className="text-[13px] text-slate">Goes to you and the admin alert recipients.</p>
          </div>
          <TestEmailButton disabled={!s.token} />
        </div>
        <div className="mt-6 pt-6 border-t border-white/[0.08] flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="font-medium text-white">Weekly leads and chats update</p>
            <p className="text-[13px] text-slate">Every Monday 8:00 New York time to {s.adminTo.join(", ")}: new applications, inbox conversations and website chats from the last 7 days.</p>
          </div>
          <WeeklyReportButton disabled={!s.token} />
        </div>
      </section>
      <section className="panel overflow-hidden">
        <div className="px-6 h-14 flex items-center justify-between border-b border-white/[0.08]">
          <span className="font-medium text-white">Recent email activity</span>
          <span className="kicker tnum">{sent} sent of last {log.length}</span>
        </div>
        {log.length === 0 ? (
          <p className="p-6 text-[14px] text-slate">No emails yet. They appear here as soon as something is sent.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <tbody>
                {log.map((e) => {
                  const m = (e.meta ?? {}) as { to?: string[]; subject?: string; error?: string | null };
                  return (
                    <tr key={e.id}>
                      <td><span className={e.action === "email.sent" ? "status-ok" : e.action === "email.failed" ? "status-danger" : "status-warn"}>{e.action.replace("email.", "")}</span></td>
                      <td>
                        <div className="text-white text-[13px]">{m.subject}</div>
                        <div className="text-[12px] text-slate truncate max-w-[280px]">{(m.to ?? []).join(", ")}</div>
                        {m.error && <div className="text-[12px] text-danger">{m.error}</div>}
                      </td>
                      <td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(e.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
    <AiSettingsPanel />
    </div>
  );
}
