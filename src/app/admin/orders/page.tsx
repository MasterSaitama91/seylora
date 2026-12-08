import { db } from "@/lib/db";
import { Badge } from "@/components/app/StatusBadge";
import { OrderActions } from "@/components/app/OrderActions";
import { fmtDate } from "@/lib/catalog";
import { formatUsd } from "@/lib/money";

export default async function Page() {
  const orders = await db.order.findMany({ include: { retailer: true, items: { include: { gemstone: true } } }, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <div className="panel overflow-x-auto">
      <table className="table min-w-[1000px]">
        <thead><tr><th>Order</th><th>Retailer</th><th>Items</th><th>Status</th><th>Subtotal</th><th>Placed</th><th>Tracking</th><th></th></tr></thead>
        <tbody>
          {orders.map((o) => <tr key={o.id}><td className="text-[13px] font-medium">{o.publicId}</td><td className="text-[13px]">{o.retailer.name}</td><td className="text-[13px]">{o.items.map((i) => i.gemstone.supplierSku).join(", ")}</td><td><Badge v={o.status} /></td><td className="tnum text-[13px]">{formatUsd(o.subtotalUsd)}</td><td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(o.createdAt)}</td><td className="text-[12px] text-slate">{o.trackingJson ? JSON.stringify(o.trackingJson) : "—"}</td><td><OrderActions orderId={o.id} status={o.status} /></td></tr>)}
          {orders.length === 0 && <tr><td colSpan={8} className="p-8 text-center text-slate">No orders yet. Orders are created from supplier-confirmed reservations.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
