import Link from "next/link";
import { db } from "@/lib/db";
import { Badge } from "@/components/app/StatusBadge";
import { HoldActions } from "@/components/app/HoldActions";
import { fmtDate } from "@/lib/catalog";
import { formatUsd } from "@/lib/money";

export default async function Page() {
  const holds = await db.availabilityHold.findMany({ include: { gemstone: { include: { supplier: true } }, retailer: true }, orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 200 });
  return (
    <div className="panel overflow-x-auto">
      <table className="table min-w-[1000px]">
        <thead><tr><th>Reference</th><th>Stone</th><th>Supplier</th><th>Retailer</th><th>Status</th><th>Price</th><th>Created</th><th>Expires</th><th></th></tr></thead>
        <tbody>
          {holds.map((h) => <tr key={h.id}><td className="text-[13px] font-medium">{h.publicId}</td><td><Link href={`/admin/inventory/${h.gemstoneId}`} className="hover:text-sapphire">{h.gemstone.supplierSku}</Link></td><td className="text-[13px]">{h.gemstone.supplier.name}</td><td className="text-[13px]">{h.retailer.name}</td><td><Badge v={h.status} /></td><td className="tnum text-[13px]">{formatUsd(h.sellPriceUsd)}</td><td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(h.createdAt)}</td><td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(h.expiresAt)}</td><td>{h.status === "PENDING_SUPPLIER_CONFIRMATION" && <HoldActions holdId={h.id} />}</td></tr>)}
          {holds.length === 0 && <tr><td colSpan={9} className="p-8 text-center text-slate">No reservations yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
