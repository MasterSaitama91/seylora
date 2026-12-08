import { db } from "@/lib/db";
import { requireSupplier } from "@/lib/auth";
import { Badge } from "@/components/app/StatusBadge";
import { fmtDate, cap, treatmentLabel } from "@/lib/catalog";
import { formatUsd } from "@/lib/money";

export default async function Page({ searchParams }: { searchParams: { state?: string } }) {
  const u = await requireSupplier();
  const gems = await db.gemstone.findMany({ where: { supplierOrgId: u.orgId!, ...(searchParams.state ? { listingState: searchParams.state as never } : {}) }, include: { media: true, holds: { where: { status: { in: ["PENDING_SUPPLIER_CONFIRMATION", "CONFIRMED"] } } } }, orderBy: [{ listingState: "asc" }, { supplierSku: "asc" }] });
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2 text-[13px]">{["", "APPROVED", "DRAFT", "PENDING_REVIEW", "REJECTED"].map((s) => <a key={s} href={s ? `?state=${s}` : "?"} className={`status-neutral hover:bg-rule ${(searchParams.state ?? "") === s ? "!bg-navy !text-white" : ""}`}>{s ? s.toLowerCase().replace("_", " ") : "all"}</a>)}</div>
      <div className="panel overflow-x-auto">
        <table className="table min-w-[1000px]">
          <thead><tr><th></th><th>SKU</th><th>Stone</th><th>Treatment</th><th>Your price</th><th>Sheet says</th><th>Platform</th><th>Media</th><th>Listing</th><th>Sheet updated</th><th>Issues</th></tr></thead>
          <tbody>{gems.map((g) => { const photos = g.media.filter((m) => m.kind === "PHOTO" && m.status === "APPROVED").length; const video = g.media.some((m) => m.kind === "VIDEO" && m.status === "APPROVED"); const thumb = g.media.find((m) => m.kind === "PHOTO" && m.status === "APPROVED" && m.storagePath); const issues = (g.validationErrors as { field: string; message: string }[] | null) ?? []; return (
            <tr key={g.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <td className="w-12">{thumb ? <img src={`/media/${thumb.storagePath}`} alt="" className="h-10 w-10 rounded-sm object-cover" /> : <div className="h-10 w-10 rounded-sm bg-sunken" />}</td>
              <td className="font-medium">{g.supplierSku}</td>
              <td className="text-[13px]"><span className="tnum">{g.caratWeight ? Number(g.caratWeight).toFixed(2) : "?"} ct</span> {cap(g.color)} {g.gemstoneType}<div className="text-[11px] text-slate">{cap(g.shape)} · {g.originCountry}</div></td>
              <td className="text-[13px]">{treatmentLabel[g.treatment]}</td>
              <td className="tnum text-[13px]">{g.supplierPriceUsd ? formatUsd(g.supplierPriceUsd) : "—"}</td>
              <td><Badge v={g.supplierAvailability} /><div className="text-[11px] text-slate tnum">qty {g.quantity}</div></td>
              <td><Badge v={g.availabilityState} />{g.holds.length > 0 && <div className="text-[11px] text-warn">held by a retailer</div>}</td>
              <td className="tnum text-[13px]">{photos}/5 · {video ? "video ✓" : "no video"}</td>
              <td><Badge v={g.listingState} /></td>
              <td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(g.supplierUpdatedAt ?? g.lastSyncedAt)}</td>
              <td className="text-[12px] text-slate max-w-[260px]">{g.sourceMissingSince ? <span className="text-danger">not in sheet since {fmtDate(g.sourceMissingSince, false)}</span> : issues.map((e) => `${e.field}: ${e.message}`).join("; ")}</td>
            </tr>
          ); })}
          {gems.length === 0 && <tr><td colSpan={11} className="p-8 text-center text-slate">Nothing imported yet. Connect your sheet under Inventory sheet.</td></tr>}</tbody>
        </table>
      </div>
      <p className="text-[12px] text-slate">Platform status can differ from your sheet: a stone reserved by a retailer stays held here even if your sheet still says AVAILABLE. Update your sheet after you confirm or reject.</p>
    </div>
  );
}
