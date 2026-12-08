import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Badge } from "@/components/app/StatusBadge";
import { SyncButton } from "@/components/app/SyncButton";
import { fmtDate } from "@/lib/catalog";

export default async function Page({ params }: { params: { id: string } }) {
  const feed = await db.supplierFeed.findUnique({ where: { id: params.id }, include: { org: true, runs: { orderBy: { startedAt: "desc" }, take: 30 }, rows: { where: { status: { not: "VALID" } }, orderBy: { lastSeenAt: "desc" }, take: 50 } } });
  if (!feed) notFound();
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-[18px] font-semibold">{feed.org.name}: {feed.name}</h2><p className="text-[13px] text-slate">{feed.sourceType} · {feed.sourceUrl ?? feed.sheetId} · tab {feed.tabName ?? "Inventory"} · schema {feed.schemaVersion}</p></div>
        <div className="flex items-center gap-3"><Badge v={feed.status} /><SyncButton feedId={feed.id} /></div>
      </div>
      {feed.lastError && <div className="panel p-4 text-[14px] text-danger whitespace-pre-line">{feed.lastError}</div>}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="panel overflow-x-auto">
          <div className="px-4 h-11 flex items-center border-b border-rule font-medium text-[14px]">Sync runs</div>
          <table className="table"><thead><tr><th>Started</th><th>Status</th><th>Seen</th><th>Added</th><th>Updated</th><th>Same</th><th>Quar.</th><th>Missing</th></tr></thead>
            <tbody>{feed.runs.map((r) => <tr key={r.id}><td className="whitespace-nowrap text-[13px]">{fmtDate(r.startedAt)}<div className="text-[11px] text-slate">{r.trigger.toLowerCase()}</div></td><td><Badge v={r.status} /></td><td className="tnum">{r.rowsSeen}</td><td className="tnum">{r.added}</td><td className="tnum">{r.updated}</td><td className="tnum">{r.unchanged}</td><td className="tnum">{r.quarantined}</td><td className="tnum">{r.missing}</td></tr>)}</tbody></table>
        </div>
        <div className="panel overflow-x-auto">
          <div className="px-4 h-11 flex items-center border-b border-rule font-medium text-[14px]">Rows needing attention</div>
          {feed.rows.length === 0 ? <p className="p-4 text-[14px] text-slate">Every row in the last sync passed validation.</p> : (
            <table className="table"><thead><tr><th>Row</th><th>SKU</th><th>Status</th><th>Issues</th></tr></thead>
              <tbody>{feed.rows.map((r) => <tr key={r.id}><td className="tnum">{r.rowNumber ?? "—"}</td><td className="font-medium">{r.supplierSku}</td><td><Badge v={r.status} /></td><td className="text-[12px] text-slate">{Array.isArray(r.validationErrors) ? (r.validationErrors as { field: string; message: string }[]).map((e) => `${e.field}: ${e.message}`).join("; ") : r.status === "MISSING" ? `missing since ${fmtDate(r.missingSince)}` : ""}</td></tr>)}</tbody></table>
          )}
        </div>
      </div>
      {feed.runs[0]?.diffJson && (
        <details className="panel p-4"><summary className="cursor-pointer font-medium text-[14px]">Latest diff ({(feed.runs[0].diffJson as unknown[]).length} entries)</summary><pre className="mt-3 text-[12px] overflow-x-auto">{JSON.stringify(feed.runs[0].diffJson, null, 2)}</pre></details>
      )}
      {feed.runs[0]?.errorSummary && <details className="panel p-4"><summary className="cursor-pointer font-medium text-[14px]">Latest run notes</summary><pre className="mt-3 text-[12px] whitespace-pre-wrap">{feed.runs[0].errorSummary}</pre></details>}
      <Link href="/admin/feeds" className="text-[14px] text-sapphire">Back to feeds</Link>
    </div>
  );
}
