import Decimal from "decimal.js";

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

export const D = (v: Decimal.Value) => new Decimal(v);

/** Round to cents, half-up. */
export const toCents = (v: Decimal.Value) => new Decimal(v).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

export function formatUsd(v: Decimal.Value | null | undefined) {
  if (v === null || v === undefined) return "";
  const n = new Decimal(v);
  return "$" + n.toDecimalPlaces(2).toNumber().toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function parseUsd(raw: unknown): Decimal | null {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim().replace(/[$,\s]/g, "");
  if (!s || !/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const d = new Decimal(s);
  return d.lte(0) ? null : d;
}
