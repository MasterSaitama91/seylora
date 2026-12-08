/** Generates the supplier inventory template (XLSX with Instructions / Inventory / Allowed Values / Example Row tabs) and a CSV. */
import ExcelJS from "exceljs";
import { writeFileSync, mkdirSync } from "fs";
import { INVENTORY_COLUMNS, ALLOWED, REQUIRED_FOR_PUBLISH, SCHEMA_VERSION } from "../src/lib/feeds/contract";

const HELP: Record<string, string> = {
  supplier_sku: "Your own unique stock code. Never reuse or change it for a stone.",
  gemstone_type: "One of the allowed values (lower case).",
  origin_country: "Country you declare. Use Unknown if not declared. Shown as supplier-declared unless a certificate documents origin.",
  carat_weight: "Decimal carats, e.g. 2.14 (up to 3 decimals).",
  length_mm: "Millimetres, e.g. 8.62", width_mm: "Millimetres", depth_mm: "Millimetres",
  treatment: "UNHEATED, HEATED, DIFFUSION_TREATED, FRACTURE_FILLED, OTHER or UNKNOWN. UNHEATED is shown as supplier-reported unless a certificate URL is attached.",
  certificate_url: "Direct https link to the PDF or lab page.",
  supplier_price_usd: "Your price to the platform in USD, e.g. 1250.00. Never shown to retailers. Retailers see this plus the platform markup.",
  availability: "AVAILABLE, ON_HOLD, SOLD or WITHDRAWN.",
  quantity: "Whole number. Unique stones are 1.",
  photo_1_url: "Direct https image link (JPG, PNG or WebP, max 15 MB). Five photos are required to publish.",
  video_url: "Direct https video link (MP4, MOV or WebM, max 60 MB). Required to publish.",
  supplier_updated_at: "Optional ISO date-time, e.g. 2026-09-20T10:00:00Z",
};

const EXAMPLE: Record<string, string> = {
  supplier_sku: "DEMO-0001", gemstone_type: "sapphire", variety: "blue sapphire", species: "corundum", origin_country: "Sri Lanka", origin_region: "Ratnapura", shape: "oval",
  carat_weight: "2.14", length_mm: "8.62", width_mm: "6.41", depth_mm: "4.12", color: "blue", color_description: "vivid medium blue", clarity: "eye clean", transparency: "transparent", cut_quality: "very good",
  treatment: "HEATED", treatment_details: "Heated only", certification_lab: "GRS", certificate_number: "GRS2026-000001", certificate_url: "https://example.com/certs/000001.pdf",
  supplier_price_usd: "1000.00", availability: "AVAILABLE", quantity: "1",
  photo_1_url: "https://example.com/photos/DEMO-0001-1.jpg", photo_2_url: "https://example.com/photos/DEMO-0001-2.jpg", photo_3_url: "https://example.com/photos/DEMO-0001-3.jpg", photo_4_url: "https://example.com/photos/DEMO-0001-4.jpg", photo_5_url: "https://example.com/photos/DEMO-0001-5.jpg",
  video_url: "https://example.com/video/DEMO-0001.mp4", description: "DEMO example row. Rows whose SKU starts with DEMO are never imported.", supplier_updated_at: "2026-09-20T10:00:00Z",
};

async function main() {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Gemstone Supply Network";
  const navy = "FF0A2540", gold = "FFD4AF37", pearl = "FFF9F8F5";

  const ins = wb.addWorksheet("Instructions");
  ins.columns = [{ width: 110 }];
  const lines = [
    `Supplier inventory template  (schema v${SCHEMA_VERSION})`,
    "",
    "1. Make a copy of this workbook (File > Make a copy in Google Sheets) and keep the tab named Inventory.",
    "2. Do not rename or reorder the header row. Column headers are the integration contract.",
    "3. One row per physical stone. supplier_sku must be unique and permanent within your inventory.",
    "4. Required to publish: " + REQUIRED_FOR_PUBLISH.join(", ") + ".",
    "5. Rows with problems are quarantined and reported in your dashboard; they never publish silently.",
    "6. The platform reads your sheet about once per hour. Your supplier_price_usd is confidential and never shown to retailers.",
    "7. Share the sheet read-only with the platform service account shown in your dashboard, or use a view-only link. Never use 'anyone with the link can edit'.",
    "8. The Example Row tab is a DEMO and is never imported. Any SKU beginning with DEMO is ignored.",
  ];
  lines.forEach((l, i) => { const r = ins.addRow([l]); if (i === 0) r.font = { bold: true, size: 14, color: { argb: navy } }; });

  const inv = wb.addWorksheet("Inventory", { views: [{ state: "frozen", ySplit: 1 }] });
  inv.columns = INVENTORY_COLUMNS.map((c) => ({ header: c, key: c, width: Math.max(14, Math.min(28, c.length + 4)) }));
  const header = inv.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: navy } };
  header.eachCell((cell, col) => {
    const name = INVENTORY_COLUMNS[col - 1];
    if (HELP[name]) cell.note = HELP[name];
    if (REQUIRED_FOR_PUBLISH.includes(name)) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF173C5A" } };
  });
  inv.autoFilter = { from: "A1", to: `${String.fromCharCode(64 + INVENTORY_COLUMNS.length)}1` };
  const listCols: Record<string, readonly string[]> = { gemstone_type: ALLOWED.gemstone_type, treatment: ALLOWED.treatment, availability: ALLOWED.availability, shape: ALLOWED.shape, transparency: ALLOWED.transparency, cut_quality: ALLOWED.cut_quality };
  for (const [col, values] of Object.entries(listCols)) {
    const idx = INVENTORY_COLUMNS.indexOf(col as never) + 1;
    const letter = String.fromCharCode(64 + idx);
    for (let r = 2; r <= 501; r++) inv.getCell(`${letter}${r}`).dataValidation = { type: "list", allowBlank: true, formulae: [`"${values.join(",")}"`], showErrorMessage: true, errorTitle: "Invalid value", error: `Use one of: ${values.join(", ")}` };
  }
  for (const col of ["carat_weight", "length_mm", "width_mm", "depth_mm", "supplier_price_usd"]) {
    const letter = String.fromCharCode(64 + INVENTORY_COLUMNS.indexOf(col as never) + 1);
    for (let r = 2; r <= 501; r++) inv.getCell(`${letter}${r}`).dataValidation = { type: "decimal", operator: "greaterThan", formulae: [0], allowBlank: true, showErrorMessage: true, error: "Positive number" };
  }
  const q = String.fromCharCode(64 + INVENTORY_COLUMNS.indexOf("quantity" as never) + 1);
  for (let r = 2; r <= 501; r++) inv.getCell(`${q}${r}`).dataValidation = { type: "whole", operator: "greaterThanOrEqual", formulae: [0], allowBlank: true, showErrorMessage: true, error: "Whole number, 0 or more" };
  // Highlight missing required cells when the row has a SKU
  const reqLetters = REQUIRED_FOR_PUBLISH.map((c) => String.fromCharCode(64 + INVENTORY_COLUMNS.indexOf(c) + 1));
  for (const L of reqLetters) inv.addConditionalFormatting({ ref: `${L}2:${L}501`, rules: [{ type: "expression", formulae: [`AND($A2<>"",${L}2="")`], style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFDE2E1" } } }, priority: 1 }] });
  inv.getRow(1).protection = { locked: true };

  const allowed = wb.addWorksheet("Allowed Values");
  allowed.columns = Object.keys(listCols).map((k) => ({ header: k, key: k, width: 22 }));
  allowed.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  allowed.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: navy } };
  const maxLen = Math.max(...Object.values(listCols).map((v) => v.length));
  for (let i = 0; i < maxLen; i++) allowed.addRow(Object.values(listCols).map((v) => v[i] ?? ""));

  const ex = wb.addWorksheet("Example Row");
  ex.columns = INVENTORY_COLUMNS.map((c) => ({ header: c, key: c, width: 18 }));
  ex.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ex.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: gold } };
  ex.addRow(INVENTORY_COLUMNS.map((c) => EXAMPLE[c] ?? ""));
  ex.getRow(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: pearl } };

  mkdirSync("public/downloads", { recursive: true });
  await wb.xlsx.writeFile("public/downloads/inventory-template.xlsx");
  writeFileSync("public/downloads/inventory-template.csv", INVENTORY_COLUMNS.join(",") + "\n" + INVENTORY_COLUMNS.map((c) => `"${(EXAMPLE[c] ?? "").replace(/"/g, '""')}"`).join(",") + "\n");
  console.log("Template written to public/downloads/");
}
main();
