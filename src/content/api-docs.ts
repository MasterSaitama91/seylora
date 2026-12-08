export const SAMPLE_GEM_RESPONSE = `{
  "id": "gem_7kq2m9x4pa3n",
  "slug": "2-14ct-blue-sri-lanka-oval-sapphire-7kq2m9x4pa3n",
  "type": "sapphire",
  "variety": "blue sapphire",
  "origin": { "country": "Sri Lanka", "region": "Ratnapura", "evidence": "supplier_declared" },
  "shape": "oval",
  "carat": 2.14,
  "dimensions_mm": { "length": 8.62, "width": 6.41, "depth": 4.12 },
  "color": "blue",
  "treatment": { "value": "HEATED", "details": "Heated only", "evidence": "certificate_attached" },
  "certification": { "lab": "GRS", "number": "GRS2026-041712", "url": "https://…" },
  "media": { "photos": ["https://…/photo-1.webp", "…"], "video": "https://…/video-1.mp4" },
  "availability": { "status": "available", "available": true, "quantity": 1, "feed_status": "fresh" },
  "price": { "amount": 1350.00, "currency": "USD", "basis": "per_stone" },
  "supplier_last_synced_at": "2026-09-22T14:02:11Z",
  "platform_updated_at": "2026-09-22T14:02:11Z",
  "change_seq": "1790092931000000"
}`;

export const ENDPOINTS: { method: string; path: string; scope: string; desc: string }[] = [
  { method: "GET", path: "/api/v1/gemstones", scope: "catalog:read", desc: "List approved gemstones at your account price. Filters: type, origin, treatment, shape, certified, color, has_video, carat_min, carat_max, price_min, price_max, available, cursor, limit (≤100)." },
  { method: "GET", path: "/api/v1/gemstones/changes?cursor=…", scope: "catalog:read", desc: "Gemstones changed since an opaque cursor, ordered by change_seq. Poll this to stay in sync." },
  { method: "GET", path: "/api/v1/gemstones/{id}", scope: "catalog:read", desc: "One gemstone by public id." },
  { method: "GET", path: "/api/v1/gemstones/{id}/availability", scope: "catalog:read", desc: "Lightweight availability check with feed freshness." },
  { method: "POST", path: "/api/v1/reservations", scope: "reservations:write", desc: "Body: { gemstone_id, idempotency_key?, notes? }. Atomically holds the stone. 409 if it is not available." },
  { method: "GET", path: "/api/v1/reservations/{id}", scope: "reservations:write", desc: "Reservation status: pending_supplier_confirmation, confirmed, expired, rejected, cancelled, converted." },
  { method: "DELETE", path: "/api/v1/reservations/{id}", scope: "reservations:write", desc: "Cancel a pending or confirmed reservation; the stone returns to the catalog. 409 if it is already ordered, expired or closed." },
  { method: "POST", path: "/api/v1/orders", scope: "orders:write", desc: "Body: { reservation_id, idempotency_key?, shipping? }. Only supplier-confirmed reservations can be ordered." },
  { method: "GET", path: "/api/v1/orders/{id}", scope: "orders:write", desc: "Order status and price snapshot." },
  { method: "GET", path: "/api/v1/orders/{id}/tracking", scope: "orders:write", desc: "Tracking details once shipped." },
  { method: "POST", path: "/api/v1/webhook-endpoints", scope: "webhooks:write", desc: "Body: { url, events[] }. Public https URLs on port 443 only; localhost and private network addresses are refused. Returns a signing secret once." },
  { method: "GET", path: "/api/v1/webhook-endpoints", scope: "webhooks:write", desc: "List your webhook endpoints." },
  { method: "DELETE", path: "/api/v1/webhook-endpoints/{id}", scope: "webhooks:write", desc: "Delete a webhook endpoint." },
];

export const SANDBOX_NOTE = "Sandbox keys (gsn_test_) only see DEMO stones. Sandbox reservations are confirmed automatically by the DEMO supplier, so you can test reserve, order and cancel end to end without contacting a real supplier. Live keys (gsn_live_) never see DEMO stones.";

export const ERRORS = [
  ["401", "unauthorized", "Missing or invalid key"],
  ["403", "forbidden / insufficient_scope", "Org not approved, or key lacks the scope"],
  ["404", "not_found", "Unknown id, or not visible to your account"],
  ["409", "not_available / feed_stale", "Stone cannot be reserved right now"],
  ["422", "validation_error", "Bad request body; details lists fields"],
  ["429", "rate_limited", "120 requests per minute per key"],
];

export const CODE = {
  curl: `curl -s https://seyloragems.com/api/v1/gemstones?type=sapphire&available=true \\
  -H "Authorization: Bearer gsn_test_YOUR_KEY"`,
  js: `const res = await fetch("https://seyloragems.com/api/v1/reservations", {
  method: "POST",
  headers: { Authorization: "Bearer gsn_test_YOUR_KEY", "Content-Type": "application/json" },
  body: JSON.stringify({ gemstone_id: "gem_7kq2m9x4pa3n", idempotency_key: crypto.randomUUID() }),
});
if (res.status === 409) console.log("Not available:", (await res.json()).error.message);`,
  php: `$ch = curl_init("https://seyloragems.com/api/v1/gemstones/changes?cursor=" . $cursor);
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_HTTPHEADER => ["Authorization: Bearer gsn_test_YOUR_KEY"]]);
$data = json_decode(curl_exec($ch), true);
foreach ($data["items"] as $gem) { /* upsert into your catalog */ }
$cursor = $data["next_cursor"];`,
  python: `import requests
r = requests.get("https://seyloragems.com/api/v1/gemstones/gem_7kq2m9x4pa3n/availability",
                 headers={"Authorization": "Bearer gsn_test_YOUR_KEY"})
print(r.json()["availability"])`,
  webhook: `// Node.js webhook verification
const [t, v1] = req.headers["x-gsn-signature"].split(",").map(p => p.split("=")[1]);
const expected = crypto.createHmac("sha256", SECRET).update(\`\${t}.\${rawBody}\`).digest("hex");
if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(v1))) return res.status(400).end();
// Deliveries are at-least-once: deduplicate on the "id" field.`,
};
