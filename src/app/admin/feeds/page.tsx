import Link from "next/link";
import { db } from "@/lib/db";
import { Badge } from "@/components/app/StatusBadge";
import { SyncButton } from "@/components/app/SyncButton";
import { feedStaleness, getSettings } from "@/lib/settings";
import { fmtDate } from "@/lib/catalog";

export default async function Page() {
  const settings = await getSettings();
  const feeds = await db.supplierFeed.findMany({ include: { org: true, runs: { orderBy: { startedAt: "desc" }, take: 1 } }, orderBy: { org: { name: "asc" } } });
  return (
    <div className="panel overflow-x-auto">
      <table className="table min-w-[900px]">
        <thead><tr><th>Supplier</th><th>Source</th><th>Status</th><th>Last success</th><th>Last run</th><th>Rows</th><th></th></tr></thead>
        <tbody>
          {feeds.map((f) => { const st = feedStaleness(f.lastSuccessAt, settings); const r = f.runs[0]; return (
            <tr key={f.id}>
              <td><Link href={`/admin/feeds/${f.id}`} className="font-medium hover:text-sapphire">{f.org.name}</Link><div className="text-[12px] text-slate">{f.name} · every {f.syncIntervalMin} min</div></td>
              <td className="text-[12px] text-slate">{f.sourceType}{f.sheetId ? ` · ${f.sheetId.slice(0, 10)}…` : ""}{f.tabName ? ` · ${f.tabName}` : ""}</td>
              <td><Badge v={f.status} /> <span className={st.level === "STALE" ? "status-danger" : st.level === "WARN" ? "status-warn" : "status-neutral"}>{st.level === "NEVER" ? "never" : `${st.hours!.toFixed(1)} h`}</span></td>
              <td className="text-[13px] whitespace-nowrap">{fmtDate(f.lastSuccessAt)}</td>
              <td className="text-[13px]">{r ? <><Badge v={r.status} /> <span className="text-slate">{fmtDate(r.startedAt)}</span></> : "—"}</td>
              <td className="tnum text-[13px]">{r ? `${r.rowsSeen} seen · +${r.added} · ~${r.updated} · ${r.quarantined} quarantined` : "—"}</td>
              <td><SyncButton feedId={f.id} /></td>
            </tr>
          ); })}
          {feeds.length === 0 && <tr><td colSpan={7} className="text-center text-slate p-8">No supplier feeds yet. Feeds are created when a supplier connects a sheet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
