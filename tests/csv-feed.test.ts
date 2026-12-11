/** Pure tests for the live CSV feed (no database needed). */
import { test } from "node:test";
import assert from "node:assert/strict";
import Papa from "papaparse";
import { toFeedRow, toCsv, hasFullMedia, FEED_COLUMNS } from "../src/lib/csv-feed";

const base = {
  id: "gem_abc123", slug: "1-99-ct-blue-sapphire-oval-gem-abc123", type: "sapphire", variety: "Blue Sapphire", species: "corundum",
  origin: { country: "Sri Lanka", region: "Ratnapura", evidence: "supplier_declared" }, shape: "Oval", carat: 1.99,
  dimensions_mm: { length: 8.1, width: 6.2, depth: 4 }, color: "blue", color_description: "Cornflower, \"vivid\"", clarity: "VS", transparency: null, cut_quality: null,
  treatment: { value: "UNHEATED", details: null, evidence: "supplier_reported" }, certification: null,
  description: "Line one,\nline two", media: { photos: ["https://seyloragems.com/media/a.webp", "https://seyloragems.com/media/b.webp"], video: null },
  availability: { status: "available", available: true, quantity: 1, feed_status: "fresh" },
  price: { amount: 675, currency: "USD", basis: "per_stone" }, supplier_last_synced_at: null, platform_updated_at: "2026-12-11T11:34:00.000Z", change_seq: "1",
} as unknown as Parameters<typeof toFeedRow>[0];

test("available stone carries the retailer price and qty", () => {
  const r = toFeedRow(base, "1.99 ct Blue Sapphire, Oval");
  assert.equal(r.status, "available");
  assert.equal(r.available, "yes");
  assert.equal(r.quantity, 1);
  assert.equal(r.price_usd, "675.00");
  assert.equal(r.product_url, "https://seyloragems.com/sapphires/1-99-ct-blue-sapphire-oval-gem-abc123");
  assert.equal(r.photo_2, "https://seyloragems.com/media/b.webp");
  assert.equal(r.photo_3, "");
});

test("sold, reserved and delisted stones go out with qty 0", () => {
  const sold = toFeedRow({ ...base, availability: { ...base.availability, status: "sold", available: false } } as typeof base, "t");
  assert.deepEqual([sold.status, sold.available, sold.quantity], ["sold", "no", 0]);
  const held = toFeedRow({ ...base, availability: { ...base.availability, status: "pending_supplier_confirmation", available: false } } as typeof base, "t");
  assert.deepEqual([held.status, held.quantity], ["on_hold", 0]);
  const gone = toFeedRow(base, "t", true);
  assert.deepEqual([gone.status, gone.available, gone.quantity], ["unavailable", "no", 0]);
});

test("CSV has the fixed header, escapes quotes/commas, and never carries cost or supplier fields", () => {
  const csv = toCsv([toFeedRow(base, "1.99 ct Blue Sapphire, Oval")]);
  const parsed = Papa.parse<string[]>(csv.trim());
  assert.deepEqual(parsed.data[0], [...FEED_COLUMNS]);
  const row = Object.fromEntries(FEED_COLUMNS.map((c, i) => [c, parsed.data[1][i]]));
  assert.equal(row.title, "1.99 ct Blue Sapphire, Oval");
  assert.equal(row.color_description, 'Cornflower, "vivid"');
  assert.equal(row.description, "Line one, line two");
  assert.ok(!/supplier|cost|markup|sku/i.test(parsed.data[0].join(",")));
});

test("formula injection is neutralised", () => {
  const csv = toCsv([{ ...toFeedRow(base, "t"), description: "=HYPERLINK(\"x\")" }]);
  assert.ok(csv.includes("'=HYPERLINK"));
});

test("full media needs 5 approved photos and an approved video", () => {
  const p = (n: number) => Array.from({ length: n }, () => ({ kind: "PHOTO", status: "APPROVED" }));
  assert.equal(hasFullMedia([...p(5), { kind: "VIDEO", status: "APPROVED" }]), true);
  assert.equal(hasFullMedia(p(5)), false);
  assert.equal(hasFullMedia([...p(4), { kind: "PHOTO", status: "PENDING" }, { kind: "VIDEO", status: "APPROVED" }]), false);
});
