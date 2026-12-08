import Link from "next/link";
import { db } from "@/lib/db";
import { requireRetailer } from "@/lib/auth";
import { Badge } from "@/components/app/StatusBadge";
import { RetailerHoldActions } from "@/components/app/RetailerActions";
import { fmtDate } from "@/lib/catalog";
import { formatUsd } from "@/lib/money";

export default async function Page() {
  const u = await requireRetailer();
  const holds = await db.availabilityHold.findMany({ where: { retailerOrgId: u.orgId! }, include: { gemstone: true, order: true }, orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 200 });
  return (
    <div className="panel overflow-x-auto">
      <table className="table min-w-[900px]">
        <thead><tr><th>Reference</th><th>Stone</th><th>Status</th><th>Price</th><th>Reserved</th><th>Expires</th><th></th></tr></thead>
        <tbody>
          {holds.map((h) => <tr key={h.id}><td className="text-[13px] font-medium">{h.publicId}</td><td><Link href={`/retailer/gemstones/${h.gemstone.publicId}`} className="hover:text-sapphire">{h.gemstone.publicId}</Link><div className="text-[11px] text-slate tnum">{h.gemstone.caratWeight ? Number(h.gemstone.caratWeight).toFixed(2) : "?"} ct {h.gemstone.color} {h.gemstone.gemstoneType}</div></td><td><Badge v={h.status} />{h.status === "PENDING_SUPPLIER_CONFIRMATION" && <div className="text-[11px] text-slate">supplier confirming</div>}</td><td className="tnum text-[13px]">{formatUsd(h.sellPriceUsd)}</td><td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(h.createdAt)}</td><td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(h.expiresAt)}</td><td>{h.order ? <Link href="/retailer/orders" className="text-[13px] text-sapphire">Order {h.order.publicId}</Link> : ["PENDING_SUPPLIER_CONFIRMATION", "CONFIRMED"].includes(h.status) ? <RetailerHoldActions holdId={h.id} confirmed={h.status === "CONFIRMED"} /> : null}</td></tr>)}
          {holds.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-slate">No reservations yet. Reserve a stone from the catalog.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
