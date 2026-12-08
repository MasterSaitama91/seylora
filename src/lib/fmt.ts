export type Fmt = "int" | "usd" | "pct";

/** Number formatting for dashboards: 1,284 / 12.9K / $4.2M; percentages as whole numbers. */
export function fmt(v: number | null | undefined, f: Fmt = "int", compactFrom = 10_000): string {
  if (v == null || Number.isNaN(v)) return "n/a";
  if (f === "pct") return Math.round(v * 100) + "%";
  const abs = Math.abs(v);
  let s: string;
  if (abs >= 1_000_000) s = (v / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  else if (abs >= compactFrom) s = (v / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
  else s = v.toLocaleString("en-US", { maximumFractionDigits: f === "usd" ? 0 : 1 });
  return (v < 0 ? "-" : "") + (f === "usd" ? "$" : "") + s.replace(/^-/, "");
}

export function fmtHours(h: number | null | undefined): string {
  if (h == null) return "n/a";
  if (h < 1) return Math.max(1, Math.round(h * 60)) + " min";
  if (h < 48) return (Math.round(h * 10) / 10) + " h";
  return Math.round(h / 24) + " days";
}
