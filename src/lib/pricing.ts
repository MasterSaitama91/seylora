import Decimal from "decimal.js";
import { db } from "./db";
import { D, toCents } from "./money";
import type { PricingRule } from "@prisma/client";

/**
 * Rule precedence (highest wins). Owner-approved default order; change only in DECISIONS.md:
 *   1. NEGOTIATED  (gemstone + retailer)  -> fixedSellUsd or markupPct
 *   2. RETAILER    (retailer custom rule)
 *   3. GEMSTONE    (gemstone override)
 *   4. CATEGORY    (gemstoneType rule)
 *   5. GLOBAL      (default 35% markup)
 *
 * Default markup is +35% ON SUPPLIER PRICE (cost x 1.35), NOT a 35% gross margin.
 */
export const DEFAULT_MARKUP_PCT = new Decimal("35");

export type PriceComputation = {
  supplierPriceUsd: Decimal;
  markupPct: Decimal;
  sellPriceUsd: Decimal;
  spreadUsd: Decimal;
  grossMarginPct: Decimal; // spread / sell price
  ruleId: string | null;
  ruleScope: string;
  explanation: string;
};

export function applyMarkup(supplierPriceUsd: Decimal.Value, markupPct: Decimal.Value): Decimal {
  return toCents(D(supplierPriceUsd).mul(D(1).plus(D(markupPct).div(100))));
}

export function computeFromRule(supplierPriceUsd: Decimal.Value, rule: PricingRule | null): PriceComputation {
  const cost = D(supplierPriceUsd);
  if (rule?.fixedSellUsd) {
    const sell = toCents(rule.fixedSellUsd);
    const spread = sell.minus(cost);
    return {
      supplierPriceUsd: cost,
      markupPct: cost.gt(0) ? spread.div(cost).mul(100).toDecimalPlaces(3) : D(0),
      sellPriceUsd: sell,
      spreadUsd: spread,
      grossMarginPct: sell.gt(0) ? spread.div(sell).mul(100).toDecimalPlaces(2) : D(0),
      ruleId: rule.id,
      ruleScope: rule.scope,
      explanation: `Negotiated fixed price ${sell.toFixed(2)} USD (rule ${rule.id}).`,
    };
  }
  const pct = rule ? D(rule.markupPct) : DEFAULT_MARKUP_PCT;
  const sell = applyMarkup(cost, pct);
  const spread = sell.minus(cost);
  return {
    supplierPriceUsd: cost,
    markupPct: pct,
    sellPriceUsd: sell,
    spreadUsd: spread,
    grossMarginPct: sell.gt(0) ? spread.div(sell).mul(100).toDecimalPlaces(2) : D(0),
    ruleId: rule?.id ?? null,
    ruleScope: rule?.scope ?? "GLOBAL",
    explanation: `${cost.toFixed(2)} × (1 + ${pct.toString()}%) = ${sell.toFixed(2)} USD, rounded half-up to cents (${rule ? rule.scope + " rule" : "global default"}).`,
  };
}

/** Resolve the effective rule for a gemstone and (optional) retailer, honoring precedence. */
export async function resolveRule(opts: { gemstoneId: string; gemstoneType: string; retailerOrgId?: string | null }) {
  const now = new Date();
  const active = { active: true, effectiveFrom: { lte: now }, OR: [{ effectiveTo: null }, { effectiveTo: { gt: now } }] };
  const rules = await db.pricingRule.findMany({
    where: {
      ...active,
      OR: [
        { scope: "NEGOTIATED", gemstoneId: opts.gemstoneId, retailerOrgId: opts.retailerOrgId ?? "__none__" },
        { scope: "RETAILER", retailerOrgId: opts.retailerOrgId ?? "__none__" },
        { scope: "GEMSTONE", gemstoneId: opts.gemstoneId },
        { scope: "CATEGORY", category: opts.gemstoneType },
        { scope: "GLOBAL" },
      ],
    },
    orderBy: { createdAt: "desc" },
  });
  const order = ["NEGOTIATED", "RETAILER", "GEMSTONE", "CATEGORY", "GLOBAL"] as const;
  for (const scope of order) {
    const r = rules.find((x) => x.scope === scope);
    if (r) return r;
  }
  return null;
}

export async function priceForRetailer(gem: { id: string; gemstoneType: string; supplierPriceUsd: Decimal | null }, retailerOrgId?: string | null) {
  if (!gem.supplierPriceUsd) return null;
  const rule = await resolveRule({ gemstoneId: gem.id, gemstoneType: gem.gemstoneType, retailerOrgId });
  return computeFromRule(gem.supplierPriceUsd, rule);
}

export async function snapshotPrice(gem: { id: string; gemstoneType: string; supplierPriceUsd: Decimal | null }, retailerOrgId: string, context: "QUOTE" | "RESERVATION" | "ORDER") {
  const calc = await priceForRetailer(gem, retailerOrgId);
  if (!calc) throw new Error("Gemstone has no valid supplier price");
  return db.priceSnapshot.create({
    data: {
      gemstoneId: gem.id,
      retailerOrgId,
      supplierPriceUsd: calc.supplierPriceUsd.toFixed(2),
      markupPct: calc.markupPct.toFixed(3),
      sellPriceUsd: calc.sellPriceUsd.toFixed(2),
      ruleId: calc.ruleId,
      ruleScope: calc.ruleScope,
      context,
    },
  });
}
