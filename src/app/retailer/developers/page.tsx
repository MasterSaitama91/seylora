import { db } from "@/lib/db";
import { requireRetailer } from "@/lib/auth";
import { ApiDocs } from "@/components/app/ApiDocs";
import { ApiKeyForm, RevokeKey, WebhookForm, DeleteWebhook, TestConsole } from "@/components/app/DevTools";
import { fmtDate } from "@/lib/catalog";
import { WEBHOOK_EVENTS } from "@/lib/api-auth";

export default async function Page() {
  const u = await requireRetailer();
  const approved = u.orgStatus === "APPROVED";
  const [keys, hooks, deliveries] = await Promise.all([
    db.apiCredential.findMany({ where: { orgId: u.orgId!, NOT: { scopes: "feed:csv" } }, orderBy: { createdAt: "desc" } }),
    db.webhookEndpoint.findMany({ where: { orgId: u.orgId! }, orderBy: { createdAt: "desc" } }),
    db.webhookDelivery.findMany({ where: { endpoint: { orgId: u.orgId! } }, orderBy: { createdAt: "desc" }, take: 20, include: { endpoint: true } }),
  ]);
  return (
    <div className="grid gap-8">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="panel">
          <div className="px-4 h-11 flex items-center border-b border-rule font-medium text-[14px]">API keys</div>
          <table className="table"><thead><tr><th>Name</th><th>Prefix</th><th>Scopes</th><th>Last used</th><th></th></tr></thead>
            <tbody>{keys.map((k) => <tr key={k.id} className={k.revokedAt ? "opacity-50" : ""}><td className="text-[13px] font-medium">{k.name}{k.sandbox && <span className="status-neutral ml-2">sandbox</span>}</td><td className="text-[12px] tnum">{k.keyPrefix}…</td><td className="text-[12px] text-slate">{k.scopes}</td><td className="text-[12px] text-slate whitespace-nowrap">{k.revokedAt ? `revoked ${fmtDate(k.revokedAt, false)}` : fmtDate(k.lastUsedAt)}</td><td>{!k.revokedAt && <RevokeKey id={k.id} />}</td></tr>)}{keys.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-slate text-[13px]">No keys yet.</td></tr>}</tbody></table>
          <div className="p-4 border-t border-rule">{approved ? <ApiKeyForm /> : <p className="text-[13px] text-slate">Keys can be created once your account is approved.</p>}</div>
        </div>
        <div className="panel">
          <div className="px-4 h-11 flex items-center border-b border-rule font-medium text-[14px]">Webhooks</div>
          <table className="table"><thead><tr><th>URL</th><th>Events</th><th>Status</th><th></th></tr></thead>
            <tbody>{hooks.map((h) => <tr key={h.id}><td className="text-[12px] break-all">{h.url}</td><td className="text-[12px] text-slate">{h.events.split(",").join(", ")}</td><td className="text-[12px]">{h.active ? <span className="status-ok">active</span> : <span className="status-danger">disabled after repeated failures</span>}</td><td><DeleteWebhook id={h.id} /></td></tr>)}{hooks.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-slate text-[13px]">No endpoints yet.</td></tr>}</tbody></table>
          <div className="p-4 border-t border-rule">{approved ? <WebhookForm events={[...WEBHOOK_EVENTS]} /> : <p className="text-[13px] text-slate">Available after approval.</p>}</div>
          {deliveries.length > 0 && <details className="p-4 border-t border-rule text-[13px]"><summary className="cursor-pointer font-medium">Recent deliveries</summary><table className="table mt-2"><tbody>{deliveries.map((d) => <tr key={d.id}><td className="text-[12px] whitespace-nowrap text-slate">{fmtDate(d.createdAt)}</td><td className="text-[12px]">{d.eventType}</td><td className="text-[12px]">{d.status.toLowerCase()} {d.lastStatus ?? ""} · attempt {d.attempts}</td></tr>)}</tbody></table></details>}
        </div>
      </div>
      {approved && <TestConsole hasKeys={keys.some((k) => !k.revokedAt)} />}
      <div><h2 className="text-[16px] font-semibold mb-4">API reference</h2><ApiDocs /></div>
    </div>
  );
}
