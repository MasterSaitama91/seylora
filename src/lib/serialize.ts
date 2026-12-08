import type { Gemstone, GemstoneMedia, SupplierFeed } from "@prisma/client";
import { priceForRetailer } from "./pricing";
import { feedStaleness, type Settings } from "./settings";
import { brand } from "@/config/brand";

/**
 * Retailer-safe view of a gemstone. This is the ONLY serializer used by public
 * pages and /api/v1. It never includes supplierPriceUsd, supplier identity,
 * markup, rule ids, or review notes.
 */
export async function serializeGemstone(
  gem: Gemstone & { media: GemstoneMedia[]; supplier?: { feeds?: SupplierFeed[] } },
  opts: { retailerOrgId?: string | null; settings: Settings; includePrice: boolean },
) {
  const photos = gem.media.filter((m) => m.kind === "PHOTO" && m.status === "APPROVED").sort((a, b) => a.slot - b.slot).map((m) => absolute(mediaUrl(m)));
  const video = gem.media.find((m) => m.kind === "VIDEO" && m.status === "APPROVED");
  const lastSync = gem.supplier?.feeds?.[0]?.lastSuccessAt ?? gem.lastSyncedAt ?? null;
  const st = feedStaleness(lastSync, opts.settings);
  const sellable = gem.availabilityState === "AVAILABLE" && st.level !== "STALE" && st.level !== "NEVER";
  const price = opts.includePrice ? await priceForRetailer(gem, opts.retailerOrgId) : null;
  return {
    id: gem.publicId,
    slug: gem.slug,
    type: gem.gemstoneType,
    variety: gem.variety,
    species: gem.species,
    origin: { country: gem.originCountry, region: gem.originRegion, evidence: gem.originEvidence === "LAB_DOCUMENTED" ? "lab_documented" : "supplier_declared" },
    shape: gem.shape,
    carat: gem.caratWeight ? Number(gem.caratWeight) : null,
    dimensions_mm: gem.lengthMm ? { length: Number(gem.lengthMm), width: gem.widthMm ? Number(gem.widthMm) : null, depth: gem.depthMm ? Number(gem.depthMm) : null } : null,
    color: gem.color,
    color_description: gem.colorDescription ? gem.colorDescription.replace(/^gemstone_\s*/i, "").replace(/_/g, " ").trim() || null : null,
    clarity: gem.clarity,
    transparency: gem.transparency,
    cut_quality: gem.cutQuality,
    treatment: { value: gem.treatment, details: gem.treatmentDetails, evidence: gem.certificateUrl ? "certificate_attached" : "supplier_reported" },
    certification: gem.certificationLab ? { lab: gem.certificationLab, number: gem.certificateNumber, url: gem.certificateUrl } : null,
    description: gem.description,
    media: { photos, video: video ? absolute(mediaUrl(video)) : null },
    availability: { status: gem.availabilityState.toLowerCase(), available: sellable, quantity: gem.quantity, feed_status: st.level.toLowerCase() },
    price: price ? { amount: Number(price.sellPriceUsd), currency: "USD", basis: "per_stone" } : null,
    supplier_last_synced_at: lastSync?.toISOString() ?? null,
    platform_updated_at: gem.platformUpdatedAt.toISOString(),
    change_seq: gem.changeSeq.toString(),
  };
}

function absolute(u: string | null) {
  return u && u.startsWith("/") ? `${brand.domain}${u}` : u;
}

export function mediaUrl(m: GemstoneMedia) {
  return m.storagePath ? `/media/${m.storagePath}` : m.sourceUrl;
}
