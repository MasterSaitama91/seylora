import { availabilityLabel } from "@/lib/catalog";

const tone: Record<string, string> = { AVAILABLE: "status-ok", PENDING_SUPPLIER_CONFIRMATION: "status-warn", CONFIRMED_RESERVED: "status-info", ORDERED: "status-info", SOLD: "status-neutral", UNAVAILABLE: "status-neutral", DRAFT: "status-neutral", PENDING_REVIEW: "status-warn", APPROVED: "status-ok", REJECTED: "status-danger", WITHDRAWN: "status-neutral", APPLICANT: "status-warn", SUSPENDED: "status-danger", ACTIVE: "status-ok", ERROR: "status-danger", PAUSED: "status-neutral", PENDING: "status-neutral", SUCCESS: "status-ok", PARTIAL: "status-warn", FAILED: "status-danger", RUNNING: "status-info", CONFIRMED: "status-ok", EXPIRED: "status-neutral", CANCELLED: "status-neutral", CONVERTED: "status-info", PLACED: "status-info", FULFILLING: "status-info", SHIPPED: "status-ok", DELIVERED: "status-ok", VALID: "status-ok", INVALID: "status-danger", MISSING: "status-warn" };
export function Badge({ v }: { v: string }) {
  return <span className={tone[v] ?? "status-neutral"}>{availabilityLabel[v] ?? v.replaceAll("_", " ").toLowerCase()}</span>;
}
