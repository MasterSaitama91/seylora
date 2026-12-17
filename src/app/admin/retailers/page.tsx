import { db } from "@/lib/db";
import { Badge } from "@/components/app/StatusBadge";
import { OrgActions } from "@/components/app/OrgActions";
import { fmtDate } from "@/lib/catalog";
import { getSessionUser } from "@/lib/auth";
import { RetailerFeed, type FeedInfo } from "@/components/app/RetailerFeed";
import { FEED_SCOPE, getFeedMeta, feedTokenOf, feedUrl, feedPreviewCounts } from "@/lib/csv-feed";

export default async function Page() {
  const u = await getSessionUser();
  const orgs = await db.organization.findMany({ where: { type: "RETAILER" }, include: { _count: { select: { holds: true, orders: true, apiKeys: true } } }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] });
  const [feedCreds, counts] = await Promise.all([db.apiCredential.findMany({ where: { scopes: FEED_SCOPE, revokedAt: null, orgId: { in: orgs.map((o) => o.id) } }, orderBy: { createdAt: "desc" } }), feedPreviewCounts()]);
  const feeds = new Map<string, FeedInfo>();
  for (const c of feedCreds) {
    if (feeds.has(c.orgId)) continue;
    const m = await getFeedMeta(c.id);
    const token = m ? feedTokenOf(m) : null;
    feeds.set(c.orgId, { url: token ? feedUrl(token) : null, fullMediaOnly: m?.fullMediaOnly ?? true, fetches: m?.fetches ?? 0, lastFetchAt: m?.lastFetchAt ?? null, lastRows: m?.lastRows ?? null });
  }
  return (
    <div className="grid gap-3">
    {u?.role === "SUPERADMIN" && <div className="flex justify-end"><a href="/admin/accounts?type=RETAILER" className="btn-secondary btn-sm">+ Create retailer account</a></div>}
    <div className="panel overflow-x-auto">
      <table className="table min-w-[1280px]">
        <thead><tr><th>Organization</th><th>Contact</th><th>Status</th><th>Application</th><th>Activity</th><th>CSV feed</th><th>Applied</th><th></th></tr></thead>
        <tbody>
          {orgs.map((o) => (
            <tr key={o.id}>
              <td><div className="font-medium">{o.name}</div><div className="text-[12px] text-slate">{[o.city, o.country].filter(Boolean).join(", ")}{o.website && <> · <a href={o.website} className="text-sapphire" target="_blank" rel="noopener">site</a></>}</div></td>
              <td className="text-[13px]">{o.contactName}<div className="text-[12px] text-slate">{o.contactEmail}{o.contactPhone ? ` · ${o.contactPhone}` : ""}</div></td>
              <td><Badge v={o.status} /></td>
              <td className="text-[12px] text-slate max-w-[280px]">{o.applicationJson ? Object.entries(o.applicationJson as Record<string, string>).filter(([, v]) => v).map(([k, v]) => <div key={k}><span className="text-ink">{k}:</span> {v}</div>) : "—"}</td>
              <td className="text-[12px] text-slate tnum">{o._count.holds} holds · {o._count.orders} orders · {o._count.apiKeys - (feeds.has(o.id) ? 1 : 0)} keys</td>
              <td className="w-[320px] align-top"><RetailerFeed orgId={o.id} approved={o.status === "APPROVED"} canEdit={u?.role === "SUPERADMIN"} feed={feeds.get(o.id) ?? null} counts={counts} /></td>
              <td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(o.createdAt, false)}</td>
              <td>{u?.role === "SUPERADMIN" ? <OrgActions orgId={o.id} status={o.status} /> : <span className="text-[12px] text-slate">SuperAdmin only</span>}</td>
            </tr>
          ))}
          {orgs.length === 0 && <tr><td colSpan={8} className="p-8 text-center text-slate">No retailers yet.</td></tr>}
        </tbody>
      </table>
    </div>
    </div>
  );
}
