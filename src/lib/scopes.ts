export const SCOPES = ["catalog:read", "reservations:write", "orders:write", "webhooks:write"] as const;
export type Scope = (typeof SCOPES)[number];
export const WEBHOOK_EVENTS = ["gemstone.updated", "gemstone.unavailable", "reservation.confirmed", "reservation.rejected", "reservation.expired", "order.confirmed", "order.shipped", "order.delivered", "order.cancelled"] as const;
