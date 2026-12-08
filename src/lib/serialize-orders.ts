import { db } from "./db";
import { formatUsd } from "./money";

const holdStatus: Record<string, string> = { PENDING_SUPPLIER_CONFIRMATION: "pending_supplier_confirmation", CONFIRMED: "confirmed", EXPIRED: "expired", REJECTED: "rejected", CANCELLED: "cancelled", CONVERTED: "converted" };

export async function serializeHold(id: string) {
  const h = await db.availabilityHold.findUniqueOrThrow({ where: { id }, include: { gemstone: true, order: true } });
  return {
    id: h.publicId,
    gemstone_id: h.gemstone.publicId,
    status: holdStatus[h.status] ?? h.status.toLowerCase(),
    price: { amount: Number(h.sellPriceUsd), currency: "USD", basis: "per_stone", display: formatUsd(h.sellPriceUsd) },
    expires_at: h.expiresAt.toISOString(),
    confirmed_at: h.confirmedAt?.toISOString() ?? null,
    released_at: h.releasedAt?.toISOString() ?? null,
    order_id: h.order?.publicId ?? null,
    created_at: h.createdAt.toISOString(),
  };
}

export async function serializeOrder(id: string) {
  const o = await db.order.findUniqueOrThrow({ where: { id }, include: { items: { include: { gemstone: true } }, hold: true } });
  return {
    id: o.publicId,
    reservation_id: o.hold?.publicId ?? null,
    status: o.status.toLowerCase(),
    items: o.items.map((i) => ({ gemstone_id: i.gemstone.publicId, quantity: i.quantity, unit_price: { amount: Number(i.sellPriceUsd), currency: "USD" } })),
    subtotal: { amount: Number(o.subtotalUsd), currency: "USD" },
    shipping: o.shippingJson ?? null,
    tracking: o.trackingJson ?? null,
    created_at: o.createdAt.toISOString(),
    updated_at: o.updatedAt.toISOString(),
  };
}
