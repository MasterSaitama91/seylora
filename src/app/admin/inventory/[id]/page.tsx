import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Badge } from "@/components/app/StatusBadge";
import { formatUsd } from "@/lib/money";
import { computeFromRule, resolveRule } from "@/lib/pricing";
import { fmtDate, cap, treatmentLabel } from "@/lib/catalog";
import { getSessionUser } from "@/lib/auth";
import { ListingActions } from "@/components/app/ListingActions";
import { INVENTORY_COLUMNS } from "@/lib/feeds/contract";

export default async function Page({ params }: { params: { id: string } }) {
  const u = await getSessionUser();
  const g = await db.gemstone.findUnique({ where: { id: params.id }, include: { supplier: { include: { feeds: { include: { rows: { where: {}, take: 0 } } } } }, media: { orderBy: [{ kind: "asc" }, { slot: "asc" }] }, events: { orderBy: { createdAt: "desc" }, take: 30 }, holds: { include: { retailer: true }, orderBy: { createdAt: "desc" }, take: 10 } } });
  if (!g) notFound();
  const row = await db.sourceInventoryRow.findFirst({ where: { supplierSku: g.supplierSku, feed: { orgId: g.supplierOrgId } } });
  const raw = (row?.rawJson ?? {}) as Record<string, string>;
  const rule = await resolveRule({ gemstoneId: g.id, gemstoneType: g.gemstoneType });
  const calc = g.supplierPriceUsd ? computeFromRule(g.supplierPriceUsd, rule) : null;
  const isSuper = u?.role === "SUPERADMIN";
  const normalized: Record<string, unknown> = { supplier_sku: g.supplierSku, gemstone_type: g.gemstoneType, variety: g.variety, species: g.species, origin_country: g.originCountry, origin_region: g.originRegion, shape: g.shape, carat_weight: g.caratWeight?.toString(), length_mm: g.lengthMm?.toString(), width_mm: g.widthMm?.toString(), depth_mm: g.depthMm?.toString(), color: g.color, color_description: g.colorDescription, clarity: g.clarity, transparency: g.transparency, cut_quality: g.cutQuality, treatment: g.treatment, treatment_details: g.treatmentDetails, certification_lab: g.certificationLab, certificate_number: g.certificateNumber, certificate_url: g.certificateUrl, supplier_price_usd: isSuper ? g.supplierPriceUsd?.toString() : "(SuperAdmin only)", availability: g.supplierAvailability, quantity: g.quantity, description: g.description, supplier_updated_at: g.supplierUpdatedAt?.toISOString() };
  const issues = Array.isArray(g.validationErrors) ? (g.validationErrors as { field: string; message: string }[]) : [];

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[12px] text-slate">{g.publicId} · <Link href={`/admin/inventory?supplier=${g.supplierOrgId}`} className="text-sapphire">{g.supplier.name}</Link></p>
          <h2 className="text-[22px] font-semibold"><span className="tnum">{g.caratWeight ? Number(g.caratWeight).toFixed(2) : "?"} ct</span> {cap(g.color)} {cap(g.variety ?? g.gemstoneType)} · {g.supplierSku}</h2>
          <div className="mt-2 flex flex-wrap gap-2"><Badge v={g.listingState} /><Badge v={g.availabilityState} /><span className="status-neutral">sheet: {g.supplierAvailability.toLowerCase()} · qty {g.quantity}</span>{g.listingState === "APPROVED" && <Link className="status-info" href={`/${g.gemstoneType === "ruby" ? "rubies" : "sapphires"}/${g.slug}`}>public page</Link>}</div>
        </div>
        <ListingActions gemstoneId={g.id} listingState={g.listingState} mediaException={g.mediaException} mediaExceptionNote={g.mediaExceptionNote} originEvidence={g.originEvidence} hasCert={!!g.certificateUrl} isSuper={isSuper} />
      </div>

      {issues.length > 0 && <div className="panel p-4 border-warn/40"><p className="font-medium text-[14px] text-warn">Publish blockers from the last import</p><ul className="mt-2 text-[13px] list-disc pl-5">{issues.map((i, k) => <li key={k}><code>{i.field}</code>: {i.message}</li>)}</ul></div>}
      {g.sourceMissingSince && <div className="panel p-4 border-danger/40 text-[14px] text-danger">Row missing from supplier sheet since {fmtDate(g.sourceMissingSince)}. Listing is withdrawn automatically after 3 consecutive healthy syncs without it, unless you act first.</div>}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="grid gap-6">
          <div className="panel overflow-x-auto">
            <div className="px-4 h-11 flex items-center border-b border-rule font-medium text-[14px]">Supplier row vs normalized record</div>
            <table className="table"><thead><tr><th>Field</th><th>Sheet value</th><th>Normalized</th></tr></thead>
              <tbody>{INVENTORY_COLUMNS.filter((c) => !c.startsWith("photo_") && c !== "video_url").map((c) => { const a = raw[c] ?? ""; const b = normalized[c] ?? ""; const diff = String(a).trim().toLowerCase() !== String(b ?? "").trim().toLowerCase() && !(c === "supplier_price_usd" && !isSuper); return <tr key={c} className={diff ? "bg-gold/10" : ""}><td className="text-[12px] text-slate">{c}</td><td className="text-[13px] break-all">{c === "supplier_price_usd" && !isSuper ? "(SuperAdmin only)" : a}</td><td className="text-[13px] break-all">{String(b ?? "")}</td></tr>; })}</tbody></table>
          </div>
          <div className="panel">
            <div className="px-4 h-11 flex items-center border-b border-rule font-medium text-[14px]">Media ({g.media.filter((m) => m.status === "APPROVED").length} approved)</div>
            <div className="p-4 grid grid-cols-3 sm:grid-cols-6 gap-3">
              {g.media.map((m) => (
                <div key={m.id} className="text-[11px]">
                  <div className="aspect-square rounded-sm bg-sunken overflow-hidden">{m.kind === "PHOTO" && m.storagePath ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/media/${m.storagePath}`} alt="" className="w-full h-full object-cover" />) : <div className="w-full h-full flex items-center justify-center text-slate">{m.kind === "VIDEO" ? "video" : "—"}</div>}</div>
                  <div className="mt-1 flex items-center gap-1"><Badge v={m.status} /><span className="text-slate">{m.kind.toLowerCase()} {m.slot}</span></div>
                  {m.error && <div className="text-danger truncate" title={m.error}>{m.error}</div>}
                </div>
              ))}
              {g.media.length === 0 && <p className="col-span-6 text-[13px] text-slate">No media URLs in the sheet.</p>}
            </div>
          </div>
          <div className="panel overflow-x-auto">
            <div className="px-4 h-11 flex items-center border-b border-rule font-medium text-[14px]">Inventory events</div>
            <table className="table"><tbody>{g.events.map((e) => <tr key={e.id}><td className="whitespace-nowrap text-[12px] text-slate">{fmtDate(e.createdAt)}</td><td className="text-[13px] font-medium">{e.type.toLowerCase().replaceAll("_", " ")}</td><td className="text-[12px] text-slate">{e.fromState ? `${e.fromState} → ${e.toState}` : e.toState ?? ""}</td><td className="text-[12px] text-slate">{e.actorType}{e.actorId ? ` ${e.actorId.slice(0, 12)}` : ""}</td><td className="text-[12px] text-slate max-w-[320px] truncate" title={JSON.stringify(e.meta)}>{e.meta ? JSON.stringify(e.meta) : ""}</td></tr>)}</tbody></table>
          </div>
        </div>
        <div className="grid gap-6 h-fit">
          {isSuper && (
            <div className="panel p-4">
              <p className="font-medium text-[14px]">Pricing (SuperAdmin)</p>
              {calc ? (
                <dl className="mt-3 text-[13px] grid gap-1.5">
                  <div className="flex justify-between"><dt className="text-slate">Supplier cost</dt><dd className="tnum">{formatUsd(calc.supplierPriceUsd)}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate">Rule</dt><dd>{calc.ruleScope}{calc.ruleId ? ` (${calc.ruleId.slice(0, 8)})` : ""}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate">Markup</dt><dd className="tnum">+{calc.markupPct.toString()}%</dd></div>
                  <div className="flex justify-between font-medium"><dt>Default sell price</dt><dd className="tnum">{formatUsd(calc.sellPriceUsd)}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate">Spread / gross margin</dt><dd className="tnum">{formatUsd(calc.spreadUsd)} · {calc.grossMarginPct.toString()}%</dd></div>
                </dl>
              ) : <p className="mt-2 text-[13px] text-danger">No valid supplier price; cannot be sold.</p>}
              <p className="mt-3 text-[12px] text-slate">Retailer-specific rules can change the sell price per account. See Pricing.</p>
            </div>
          )}
          <div className="panel p-4">
            <p className="font-medium text-[14px]">Evidence</p>
            <dl className="mt-3 text-[13px] grid gap-1.5">
              <div className="flex justify-between"><dt className="text-slate">Treatment</dt><dd>{treatmentLabel[g.treatment]} · {g.certificateUrl ? "certificate attached" : "supplier-reported"}</dd></div>
              <div className="flex justify-between"><dt className="text-slate">Origin</dt><dd>{g.originCountry} · {g.originEvidence === "LAB_DOCUMENTED" ? "lab documented" : "supplier-declared"}</dd></div>
              {g.certificateUrl && <div className="flex justify-between"><dt className="text-slate">Report</dt><dd><a href={g.certificateUrl} target="_blank" rel="noopener" className="text-sapphire underline">{g.certificationLab} {g.certificateNumber}</a></dd></div>}
            </dl>
          </div>
          <div className="panel p-4">
            <p className="font-medium text-[14px]">Holds</p>
            {g.holds.length === 0 ? <p className="mt-2 text-[13px] text-slate">No reservations yet.</p> : <ul className="mt-2 text-[13px] space-y-1.5">{g.holds.map((h) => <li key={h.id} className="flex justify-between gap-2"><span>{h.retailer.name} · <Badge v={h.status} /></span><span className="tnum text-slate">{formatUsd(h.sellPriceUsd)}</span></li>)}</ul>}
          </div>
          {g.reviewNotes && <div className="panel p-4 text-[13px]"><p className="font-medium">Review notes</p><p className="mt-1 text-slate whitespace-pre-line">{g.reviewNotes}</p></div>}
        </div>
      </div>
    </div>
  );
}
