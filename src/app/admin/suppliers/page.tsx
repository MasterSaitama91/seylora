import { db } from "@/lib/db";
import { Badge } from "@/components/app/StatusBadge";
import { OrgActions } from "@/components/app/OrgActions";
import { fmtDate } from "@/lib/catalog";
import { getSessionUser } from "@/lib/auth";

export default async function Page() {
  const u = await getSessionUser();
  const orgs = await db.organization.findMany({ where: { type: "SUPPLIER" }, include: { _count: { select: { gemstones: true, feeds: true } } }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] });
  return (
    <div className="grid gap-3">
    {u?.role === "SUPERADMIN" && <div className="flex justify-end"><a href="/admin/accounts?type=SUPPLIER" className="btn-secondary btn-sm">+ Create supplier account</a></div>}
    <div className="panel overflow-x-auto">
      <table className="table min-w-[1000px]">
        <thead><tr><th>Organization</th><th>Contact</th><th>Status</th><th>Application</th><th>Activity</th><th>Applied</th><th></th></tr></thead>
        <tbody>
          {orgs.map((o) => (
            <tr key={o.id}>
              <td><div className="font-medium">{o.name}</div><div className="text-[12px] text-slate">{[o.city, o.country].filter(Boolean).join(", ")}{o.website && <> · <a href={o.website} className="text-sapphire" target="_blank" rel="noopener">site</a></>}</div></td>
              <td className="text-[13px]">{o.contactName}<div className="text-[12px] text-slate">{o.contactEmail}{o.contactPhone ? ` · ${o.contactPhone}` : ""}</div></td>
              <td><Badge v={o.status} /></td>
              <td className="text-[12px] text-slate max-w-[280px]">{o.applicationJson ? Object.entries(o.applicationJson as Record<string, string>).filter(([, v]) => v).map(([k, v]) => <div key={k}><span className="text-ink">{k}:</span> {v}</div>) : "—"}</td>
              <td className="text-[12px] text-slate tnum">{o._count.gemstones} stones · {o._count.feeds} feeds</td>
              <td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(o.createdAt, false)}</td>
              <td>{u?.role === "SUPERADMIN" ? <OrgActions orgId={o.id} status={o.status} /> : <span className="text-[12px] text-slate">SuperAdmin only</span>}</td>
            </tr>
          ))}
          {orgs.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-slate">No suppliers yet.</td></tr>}
        </tbody>
      </table>
    </div>
    </div>
  );
}
