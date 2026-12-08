import { z } from "zod";
import { parseUsd } from "../money";

export const SCHEMA_VERSION = "1.0";

/** Header names are the integration contract. Order matters for the template only. */
export const INVENTORY_COLUMNS = [
  "supplier_sku",
  "gemstone_type",
  "variety",
  "species",
  "origin_country",
  "origin_region",
  "shape",
  "carat_weight",
  "length_mm",
  "width_mm",
  "depth_mm",
  "color",
  "color_description",
  "clarity",
  "transparency",
  "cut_quality",
  "treatment",
  "treatment_details",
  "certification_lab",
  "certificate_number",
  "certificate_url",
  "supplier_price_usd",
  "availability",
  "quantity",
  "photo_1_url",
  "photo_2_url",
  "photo_3_url",
  "photo_4_url",
  "photo_5_url",
  "video_url",
  "description",
  "supplier_updated_at",
] as const;

export type InventoryColumn = (typeof INVENTORY_COLUMNS)[number];
export type RawRow = Record<string, string>;

export const ALLOWED = {
  gemstone_type: ["sapphire", "ruby", "spinel", "emerald", "garnet", "alexandrite", "other"],
  treatment: ["UNHEATED", "HEATED", "DIFFUSION_TREATED", "FRACTURE_FILLED", "OTHER", "UNKNOWN"],
  availability: ["AVAILABLE", "ON_HOLD", "SOLD", "WITHDRAWN"],
  shape: ["oval", "cushion", "round", "pear", "emerald", "heart", "marquise", "radiant", "princess", "trillion", "octagon", "cabochon", "other"],
  transparency: ["transparent", "semi-transparent", "translucent", "opaque"],
  cut_quality: ["excellent", "very good", "good", "fair", "native"],
} as const;

export const REQUIRED_FOR_PUBLISH: InventoryColumn[] = [
  "supplier_sku",
  "gemstone_type",
  "shape",
  "carat_weight",
  "treatment",
  "origin_country",
  "supplier_price_usd",
  "availability",
  "quantity",
  "photo_1_url",
  "photo_2_url",
  "photo_3_url",
  "photo_4_url",
  "photo_5_url",
  "video_url",
];

const httpsUrl = z
  .string()
  .trim()
  .url()
  .refine((u) => u.startsWith("https://"), "must start with https://");

const decimalStr = (max: number, places: number) =>
  z
    .string()
    .trim()
    .regex(new RegExp(`^\\d+(\\.\\d{1,${places}})?$`), `must be a number with up to ${places} decimals`)
    .refine((v) => Number(v) > 0 && Number(v) <= max, `must be between 0 and ${max}`);

const lower = (v: string) => v.trim().toLowerCase();
const upper = (v: string) => v.trim().toUpperCase();
const optional = <T extends z.ZodTypeAny>(s: T) => z.preprocess((v) => (v === "" || v === undefined || v === null ? undefined : v), s.optional());

export const rowSchema = z.object({
  supplier_sku: z.string().trim().min(1, "required").max(64).regex(/^[A-Za-z0-9_\-./]+$/, "letters, numbers, - _ . / only"),
  gemstone_type: z.preprocess(lower, z.enum(ALLOWED.gemstone_type)),
  variety: optional(z.string().trim().max(80)),
  species: optional(z.string().trim().max(80)),
  origin_country: z.string().trim().min(1, "required (use Unknown if not declared)").max(80),
  origin_region: optional(z.string().trim().max(120)),
  shape: z.preprocess(lower, z.enum(ALLOWED.shape)),
  carat_weight: decimalStr(5000, 3),
  length_mm: optional(decimalStr(500, 2)),
  width_mm: optional(decimalStr(500, 2)),
  depth_mm: optional(decimalStr(500, 2)),
  color: optional(z.string().trim().max(80)),
  color_description: optional(z.string().trim().max(240)),
  clarity: optional(z.string().trim().max(80)),
  transparency: optional(z.preprocess(lower, z.enum(ALLOWED.transparency))),
  cut_quality: optional(z.preprocess(lower, z.enum(ALLOWED.cut_quality))),
  treatment: z.preprocess((v) => upper(String(v ?? "")).replace(/[\s-]+/g, "_"), z.enum(ALLOWED.treatment)),
  treatment_details: optional(z.string().trim().max(2000)),
  certification_lab: optional(z.string().trim().max(80)),
  certificate_number: optional(z.string().trim().max(80)),
  certificate_url: optional(httpsUrl),
  supplier_price_usd: z.string().refine((v) => parseUsd(v) !== null, "positive USD amount, e.g. 1250.00"),
  availability: z.preprocess(upper, z.enum(ALLOWED.availability)),
  quantity: z.string().trim().regex(/^\d+$/, "whole number").refine((v) => Number(v) >= 0 && Number(v) <= 100000, "0 to 100000"),
  photo_1_url: optional(httpsUrl),
  photo_2_url: optional(httpsUrl),
  photo_3_url: optional(httpsUrl),
  photo_4_url: optional(httpsUrl),
  photo_5_url: optional(httpsUrl),
  video_url: optional(httpsUrl),
  description: optional(z.string().trim().max(4000)),
  supplier_updated_at: optional(z.string().trim().max(40)),
});

export type ValidRow = z.infer<typeof rowSchema>;
export type FieldError = { field: string; message: string };

export function validateRow(raw: RawRow): { ok: true; row: ValidRow; publishBlockers: FieldError[] } | { ok: false; errors: FieldError[] } {
  const res = rowSchema.safeParse(raw);
  if (!res.success) {
    return { ok: false, errors: res.error.issues.map((i) => ({ field: String(i.path[0] ?? ""), message: i.message })) };
  }
  const row = res.data;
  const blockers: FieldError[] = [];
  for (const f of REQUIRED_FOR_PUBLISH) {
    const v = (row as Record<string, unknown>)[f];
    if (v === undefined || v === "") blockers.push({ field: f, message: "required before the listing can be published" });
  }
  if (Number(row.quantity) === 0 && row.availability === "AVAILABLE") blockers.push({ field: "quantity", message: "AVAILABLE with quantity 0 is contradictory" });
  if (row.treatment === "UNHEATED" && !row.certificate_url) blockers.push({ field: "certificate_url", message: "UNHEATED will be shown as supplier-reported until a certificate is attached" });
  return { ok: true, row, publishBlockers: blockers };
}

/** Protect downstream spreadsheet exports from formula injection. */
export function sanitizeCell(v: string) {
  return /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
}
