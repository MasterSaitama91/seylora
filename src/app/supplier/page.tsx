import Link from "next/link";
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { requireSupplier } from "@/lib/auth";
import { Badge } from "@/components/app/StatusBadge";
import { Stat, Empty } from "@/components/app/AppShell";
import { feedStaleness, getSettings } from "@/lib/settings";
import { fmtDate } from "@/lib/catalog";
import { SupplierSync, SupplierHoldActions } from "@/components/app/SupplierActions";

export default async function Page() {
  const u = await requireSupplier();
  const orgId = u.orgId!;
  const settings = await getSettings();
  const [org, feed, holds, counts, issues] = await Promise.all([
    db.organization.findUnique({ where: { id: orgId } }),
    db.supplierFeed.findFirst({ where: { orgId }, include: { runs: { orderBy: { startedAt: "desc" }, take: 1 }, rows: { where: { status: { not: "VALID" } }, take: 20 } } }),
    db.availabilityHold.findMany({ where: { status: "PENDING_SUPPLIER_CONFIRMATION", gemstone: { supplierOrgId: orgId } }, include: { gemstone: true }, orderBy: { expiresAt: "asc" } }),
    Promise.all(["APPROVED", "DRAFT", "PENDING_REVIEW", "REJECTED"].map((s) => db.gemstone.count({ where: { supplierOrgId: orgId, listingState: s as never } }))),
    db.gemstone.findMany({ where: { supplierOrgId: orgId, validationErrors: { not: Prisma.DbNull } }, take: 10, orderBy: { updatedAt: "desc" } }),
  ]);
  const st = feed ? feedStaleness(feed.lastSuccessAt, settings) : null;
  return (
    <div className="grid gap-6">
      {org?.status !== "APPROVED" && <div className="panel p-4 border-warn/40 text-[14px]"><span className="font-medium">Your account is {org?.status.toLowerCase()}.</span> You can prepare and validate your sheet now; imports and publishing start when the application is approved.</div>}
      {!feed ? (
        <Empty title="Connect your inventory sheet" body="Copy the template, fill in one row per stone, then paste the sheet link here. We validate every row before anything is imported." cta={<Link href="/supplier/feed" className="btn-primary btn-sm">Set up the sheet</Link>} />
      ) : (
        <div className="panel p-5 grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="font-medium text-[15px]">{feed.name}</p><p className="text-[13px] text-slate">Reads about every {feed.syncIntervalMin} minutes · last successful import {fmtDate(feed.lastSuccessAt)}</p></div>
            <div className="flex items-center gap-2"><Badge v={feed.status} />{st && <span className={st.level === "STALE" ? "status-danger" : st.level === "WARN" ? "status-warn" : "status-neutral"}>{st.level === "NEVER" ? "not imported yet" : `${st.hours!.toFixed(1)} h ago`}</span>}<SupplierSync feedId={feed.id} /></div>
          </div>
          {feed.lastError && <p className="text-[13px] text-danger whitespace-pre-line">{feed.lastError}</p>}
          {feed.runs[0] && <p className="text-[13px] text-slate tnum">Last run: {feed.runs[0].rowsSeen} rows seen · {feed.runs[0].added} added · {feed.runs[0].updated} updated · {feed.runs[0].quarantined} need fixes · {feed.runs[0].missing} missing</p>}
        </div>
      )}
      <div className="flex flex-wrap gap-3"><Stat label="Live listings" value={counts[0]} tone="ok" /><Stat label="Drafts" value={counts[1]} /><Stat label="In review" value={counts[2]} /><Stat label="Rejected" value={counts[3]} tone={counts[3] ? "danger" : undefined} /><Stat label="Reservations to confirm" value={(holds ?? []).length} tone={(holds ?? []).length ? "warn" : undefined} /></div>
      {(holds ?? []).length > 0 && (
        <div className="panel"><div className="px-4 h-11 flex items-center border-b border-rule font-medium text-[14px]">Confirm you still hold these stones</div>
          <table className="table"><tbody>{(holds ?? []).map((h) => <tr key={h.id}><td className="font-medium">{h.gemstone.supplierSku}</td><td className="text-[12px] text-slate">reserved {fmtDate(h.createdAt)} · expires {fmtDate(h.expiresAt)}</td><td><SupplierHoldActions holdId={h.id} /></td></tr>)}</tbody></table></div>
      )}
      {((feed?.rows ?? []).length ?? 0) > 0 || (issues ?? []).length > 0 ? (
        <div className="panel"><div className="px-4 h-11 flex items-center justify-between border-b border-rule"><span className="font-medium text-[14px]">Rows that need fixing</span><Link href="/supplier/inventory" className="text-[13px] text-sapphire">All listings</Link></div>
          <table className="table"><thead><tr><th>SKU</th><th>Row</th><th>What to fix</th></tr></thead><tbody>
            {(feed?.rows ?? []).map((r) => <tr key={r.id}><td className="font-medium">{r.supplierSku}</td><td className="tnum">{r.rowNumber ?? "—"}</td><td className="text-[13px] text-slate">{r.status === "MISSING" ? "Row no longer in your sheet. Put it back or it will be withdrawn." : (r.validationErrors as { field: string; message: string }[] | null)?.map((e) => `${e.field}: ${e.message}`).join("; ")}</td></tr>)}
            {(issues ?? []).filter((g) => !(feed?.rows ?? []).some((r) => r.supplierSku === g.supplierSku)).map((g) => <tr key={g.id}><td className="font-medium">{g.supplierSku}</td><td></td><td className="text-[13px] text-slate">{((g.validationErrors ?? []) as { field: string; message: string }[]).map((e) => `${e.field}: ${e.message}`).join("; ")}</td></tr>)}
          </tbody></table></div>
      ) : null}
    </div>
  );
}
