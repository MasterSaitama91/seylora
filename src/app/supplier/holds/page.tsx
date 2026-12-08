import { db } from "@/lib/db";
import { requireSupplier } from "@/lib/auth";
import { Badge } from "@/components/app/StatusBadge";
import { SupplierHoldActions } from "@/components/app/SupplierActions";
import { fmtDate } from "@/lib/catalog";

export default async function Page() {
  const u = await requireSupplier();
  const holds = await db.availabilityHold.findMany({ where: { gemstone: { supplierOrgId: u.orgId! } }, include: { gemstone: true, order: true }, orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 200 });
  return (
    <div className="panel overflow-x-auto">
      <table className="table min-w-[800px]">
        <thead><tr><th>Reference</th><th>Stone</th><th>Status</th><th>Reserved</th><th>Expires</th><th>Order</th><th></th></tr></thead>
        <tbody>
          {holds.map((h) => <tr key={h.id}><td className="text-[13px] font-medium">{h.publicId}</td><td>{h.gemstone.supplierSku}</td><td><Badge v={h.status} /></td><td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(h.createdAt)}</td><td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(h.expiresAt)}</td><td className="text-[12px]">{h.order ? <Badge v={h.order.status} /> : "—"}</td><td>{h.status === "PENDING_SUPPLIER_CONFIRMATION" && <SupplierHoldActions holdId={h.id} />}</td></tr>)}
          {holds.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-slate">No reservations yet. When a retailer reserves one of your stones you confirm it here.</td></tr>}
        </tbody>
      </table>
      <p className="p-4 text-[12px] text-slate border-t border-rule">Retailer identities and prices are not shown to suppliers. Confirm only if the stone is physically in your possession and unsold.</p>
    </div>
  );
}
