import Link from "next/link";
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { Stat } from "@/components/app/AppShell";
import { Badge } from "@/components/app/StatusBadge";
import { feedStaleness, getSettings } from "@/lib/settings";
import { fmtDate } from "@/lib/catalog";
import { SyncButton } from "@/components/app/SyncButton";
import { HoldActions } from "@/components/app/HoldActions";

export default async function Page() {
  const settings = await getSettings();
  const [feeds, applicants, review, holds, orders, conflicts, counts] = await Promise.all([
    db.supplierFeed.findMany({ include: { org: true }, orderBy: { lastSuccessAt: "asc" } }),
    db.organization.findMany({ where: { status: "APPLICANT" }, orderBy: { createdAt: "asc" }, take: 10 }),
    db.gemstone.findMany({ where: { listingState: "PENDING_REVIEW" }, include: { supplier: true }, orderBy: { updatedAt: "asc" }, take: 10 }),
    db.availabilityHold.findMany({ where: { status: "PENDING_SUPPLIER_CONFIRMATION" }, include: { gemstone: true, retailer: true }, orderBy: { expiresAt: "asc" }, take: 10 }),
    db.order.findMany({ where: { status: { in: ["PLACED", "CONFIRMED", "FULFILLING"] } }, include: { retailer: true }, orderBy: { createdAt: "asc" }, take: 10 }),
    db.inventoryEvent.findMany({ where: { type: "SOURCE_CONFLICT", createdAt: { gt: new Date(Date.now() - 7 * 86400_000) } }, include: { gemstone: true }, orderBy: { createdAt: "desc" }, take: 10 }),
    Promise.all([db.gemstone.count({ where: { listingState: "APPROVED", availabilityState: "AVAILABLE" } }), db.gemstone.count({ where: { listingState: "DRAFT" } }), db.gemstone.count({ where: { validationErrors: { not: Prisma.DbNull } } }), db.organization.count({ where: { type: "RETAILER", status: "APPROVED" } })]),
  ]);
  const feedRows = feeds.map((f) => ({ f, st: feedStaleness(f.lastSuccessAt, settings) }));
  const problems = feedRows.filter((r) => r.f.status === "ERROR" || r.st.level !== "FRESH");

  return (
    <div className="grid gap-8">
      {/* Exceptions first */}
      <section>
        <h2 className="text-[16px] font-semibold">Needs attention</h2>
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div className="panel">
            <div className="px-4 h-11 flex items-center justify-between border-b border-rule"><span className="font-medium text-[14px]">Feed health</span><Link href="/admin/feeds" className="text-[13px] text-sapphire">All feeds</Link></div>
            {problems.length === 0 ? <p className="p-4 text-[14px] text-slate">All {feeds.length} feeds synced within {settings.staleWarnHours} hours.</p> : (
              <table className="table"><tbody>{problems.map(({ f, st }) => (
                <tr key={f.id}><td><Link href={`/admin/feeds/${f.id}`} className="font-medium hover:text-sapphire">{f.org.name}</Link><div className="text-[12px] text-slate">{f.name}</div></td><td><Badge v={f.status} /> <span className={st.level === "STALE" ? "status-danger" : st.level === "WARN" ? "status-warn" : "status-neutral"}>{st.level === "NEVER" ? "never synced" : `${st.hours!.toFixed(1)} h ago`}</span></td><td className="text-[12px] text-danger max-w-[240px] truncate">{f.lastError}</td><td><SyncButton feedId={f.id} /></td></tr>
              ))}</tbody></table>
            )}
          </div>
          <div className="panel">
            <div className="px-4 h-11 flex items-center justify-between border-b border-rule"><span className="font-medium text-[14px]">Stock conflicts (7 days)</span><Link href="/admin/inventory?conflicts=1" className="text-[13px] text-sapphire">Review</Link></div>
            {conflicts.length === 0 ? <p className="p-4 text-[14px] text-slate">No supplier sheet has contradicted a platform hold or order.</p> : (
              <table className="table"><tbody>{conflicts.map((c) => <tr key={c.id}><td><Link href={`/admin/inventory/${c.gemstoneId}`} className="font-medium hover:text-sapphire">{c.gemstone.supplierSku}</Link></td><td className="text-[12px] text-slate">{((c.meta as { conflicts?: string[] })?.conflicts ?? []).join("; ")}</td><td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(c.createdAt)}</td></tr>)}</tbody></table>
            )}
          </div>
          <div className="panel">
            <div className="px-4 h-11 flex items-center justify-between border-b border-rule"><span className="font-medium text-[14px]">Reservations awaiting supplier confirmation</span><Link href="/admin/holds" className="text-[13px] text-sapphire">All</Link></div>
            {holds.length === 0 ? <p className="p-4 text-[14px] text-slate">None pending.</p> : (
              <table className="table"><tbody>{holds.map((h) => <tr key={h.id}><td><Link href={`/admin/inventory/${h.gemstoneId}`} className="font-medium hover:text-sapphire">{h.gemstone.supplierSku}</Link><div className="text-[12px] text-slate">{h.retailer.name}</div></td><td className="text-[12px] text-slate whitespace-nowrap">expires {fmtDate(h.expiresAt)}</td><td><HoldActions holdId={h.id} /></td></tr>)}</tbody></table>
            )}
          </div>
          <div className="panel">
            <div className="px-4 h-11 flex items-center justify-between border-b border-rule"><span className="font-medium text-[14px]">Applications and reviews</span></div>
            <div className="p-4 grid gap-3 text-[14px]">
              <div className="flex justify-between"><span>Pending applications</span><Link href="/admin/suppliers" className="tnum font-medium text-sapphire">{applicants.length}</Link></div>
              <div className="flex justify-between"><span>Listings pending review</span><Link href="/admin/inventory?state=PENDING_REVIEW" className="tnum font-medium text-sapphire">{review.length}</Link></div>
              <div className="flex justify-between"><span>Open orders</span><Link href="/admin/orders" className="tnum font-medium text-sapphire">{orders.length}</Link></div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-[16px] font-semibold">Platform</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <Stat label="Sellable now" value={counts[0]} tone="ok" />
          <Stat label="Drafts (incomplete)" value={counts[1]} />
          <Stat label="Rows with issues" value={counts[2]} tone={counts[2] ? "warn" : undefined} />
          <Stat label="Approved retailers" value={counts[3]} />
          <Stat label="Feeds" value={feeds.length} />
        </div>
      </section>
    </div>
  );
}
