import { db } from "./db";

export const DEFAULT_SETTINGS = {
  staleWarnHours: 2,
  staleHideHours: 4,
  holdTtlMinutes: 48 * 60,
  pricingVisibility: "TRADE_ONLY" as "TRADE_ONLY" | "PUBLIC",
};
export type Settings = typeof DEFAULT_SETTINGS;

export async function getSettings(): Promise<Settings> {
  const rows = await db.platformSetting.findMany();
  const out = { ...DEFAULT_SETTINGS } as Record<string, unknown>;
  for (const r of rows) if (r.key in DEFAULT_SETTINGS) out[r.key] = r.value;
  return out as Settings;
}

export type Staleness = { level: "FRESH" | "WARN" | "STALE" | "NEVER"; hours: number | null };
export function feedStaleness(lastSuccessAt: Date | null | undefined, s: Settings): Staleness {
  if (!lastSuccessAt) return { level: "NEVER", hours: null };
  const hours = (Date.now() - lastSuccessAt.getTime()) / 3_600_000;
  if (hours > s.staleHideHours) return { level: "STALE", hours };
  if (hours > s.staleWarnHours) return { level: "WARN", hours };
  return { level: "FRESH", hours };
}
