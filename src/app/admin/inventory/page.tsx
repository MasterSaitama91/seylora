import Link from "next/link";
import { db } from "@/lib/db";
import { Badge } from "@/components/app/StatusBadge";
import { formatUsd } from "@/lib/money";
import { applyMarkup, DEFAULT_MARKUP_PCT } from "@/lib/pricing";
import { fmtDate, cap } from "@/lib/catalog";
import { getSessionUser } from "@/lib/auth";

export default async function Page({ searchParams }: { searchParams: { state?: string; q?: string; conflicts?: string; supplier?: string } }) {
  const u = await getSessionUser();
  const showCost = u?.role === "SUPERADMIN";
  const where = {
    ...(searchParams.state ? { listingState: searchParams.state as never } : {}),
    ...(searchParams.supplier ? { supplierOrgId: searchParams.supplier } : {}),
    ...(searchParams.q ? { OR: [{ supplierSku: { contains: searchParams.q } }, { publicId: { contains: searchParams.q } }, { color: { contains: searchParams.q } }] } : {}),
    ...(searchParams.conflicts ? { events: { some: { type: "SOURCE_CONFLICT" } } } : {}),
  };
  const [gems, suppliers] = await Promise.all([
    db.gemstone.findMany({ where, include: { supplier: true, media: true, holds: { where: { status: { in: ["PENDING_SUPPLIER_CONFIRMATION", "CONFIRMED"] } } } }, orderBy: [{ listingState: "asc" }, { updatedAt: "desc" }], take: 200 }),
    db.organization.findMany({ where: { type: "SUPPLIER" }, orderBy: { name: "asc" } }),
  ]);
  const globalRule = await db.pricingRule.findFirst({ where: { scope: "GLOBAL", active: true }, orderBy: { createdAt: "desc" } });
  const pct = globalRule ? globalRule.markupPct : DEFAULT_MARKUP_PCT;
  return (
    <div className="grid gap-4">
      <form className="panel p-3 flex flex-wrap gap-2 items-end text-[14px]">
        <div><label className="label" htmlFor="supplier">Supplier</label><select id="supplier" name="supplier" defaultValue={searchParams.supplier ?? ""} className="field h-10"><option value="">All</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div><label className="label" htmlFor="state">Listing state</label><select id="state" name="state" defaultValue={searchParams.state ?? ""} className="field h-10"><option value="">All</option>{["DRAFT", "PENDING_REVIEW", "APPROVED", "REJECTED", "WITHDRAWN"].map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label className="label" htmlFor="q">Search</label><input id="q" name="q" defaultValue={searchParams.q ?? ""} placeholder="SKU, id, colour" className="field h-10" /></div>
        <button className="btn-primary btn-sm">Filter</button><Link href="/admin/inventory" className="btn-quiet btn-sm">Reset</Link>
      </form>
      <div className="panel overflow-x-auto">
        <table className="table min-w-[1100px]">
          <thead><tr><th></th><th>SKU / id</th><th>Supplier</th><th>Stone</th><th>Treatment</th><th>Media</th><th>Sheet says</th><th>Platform</th><th>Listing</th>{showCost && <><th>Cost</th><th>Sell (+{pct.toString()}%)</th></>}<th>Synced</th></tr></thead>
          <tbody>
            {gems.map((g) => { const photos = g.media.filter((m) => m.kind === "PHOTO" && m.status === "APPROVED").length; const video = g.media.some((m) => m.kind === "VIDEO" && m.status === "APPROVED"); const thumb = g.media.find((m) => m.kind === "PHOTO" && m.status === "APPROVED" && m.storagePath); const issues = Array.isArray(g.validationErrors) ? (g.validationErrors as unknown[]).length : 0; return (
              <tr key={g.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <td className="w-12">{thumb ? <img src={`/media/${thumb.storagePath}`} alt="" className="h-10 w-10 rounded-sm object-cover bg-sunken" /> : <div className="h-10 w-10 rounded-sm bg-sunken" />}</td>
                <td><Link href={`/admin/inventory/${g.id}`} className="font-medium hover:text-sapphire">{g.supplierSku}</Link><div className="text-[11px] text-slate">{g.publicId}</div></td>
                <td className="text-[13px]">{g.supplier.name}</td>
                <td className="text-[13px]"><span className="tnum">{g.caratWeight ? Number(g.caratWeight).toFixed(2) : "?"} ct</span> {cap(g.color)} {g.gemstoneType}<div className="text-[11px] text-slate">{cap(g.shape)} · {g.originCountry}</div></td>
                <td className="text-[13px]">{g.treatment.toLowerCase().replace("_", " ")}{g.certificateUrl ? <div className="text-[11px] text-sapphire">cert</div> : null}</td>
                <td className="text-[13px] tnum">{photos}/5 · {video ? "video" : "no video"}{g.mediaException && <div className="text-[11px] text-warn">exception</div>}</td>
                <td><Badge v={g.supplierAvailability} /><div className="text-[11px] text-slate tnum">qty {g.quantity}</div></td>
                <td><Badge v={g.availabilityState} />{g.holds.length > 0 && <div className="text-[11px] text-slate">{g.holds.length} hold</div>}</td>
                <td><Badge v={g.listingState} />{issues > 0 && <div className="text-[11px] text-warn">{issues} issue{issues > 1 ? "s" : ""}</div>}{g.sourceMissingSince && <div className="text-[11px] text-danger">missing from sheet</div>}</td>
                {showCost && <><td className="tnum text-[13px]">{g.supplierPriceUsd ? formatUsd(g.supplierPriceUsd) : "—"}</td><td className="tnum text-[13px] font-medium">{g.supplierPriceUsd ? formatUsd(applyMarkup(g.supplierPriceUsd, pct)) : "—"}</td></>}
                <td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(g.lastSyncedAt)}</td>
              </tr>
            ); })}
            {gems.length === 0 && <tr><td colSpan={13} className="p-8 text-center text-slate">No gemstones match.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-[12px] text-slate">Sell price column shows the global default markup only; retailer-specific and negotiated rules apply per account. Cost is visible to SuperAdmin only.</p>
    </div>
  );
}
