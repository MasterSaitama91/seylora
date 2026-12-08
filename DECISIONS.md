# Decisions

| # | Decision | Why | Alternatives |
|---|----------|-----|--------------|
| 1 | MySQL/MariaDB instead of Postgres; DB-backed `JobQueue` + `node-cron` instead of Redis/BullMQ | Matches server2 (cPanel, MariaDB 10.6, PM2, no Redis). One less service to operate. Row locking via conditional `updateMany` gives the same atomicity guarantee. | Postgres + BullMQ (brief default). Migrate later if volume demands. |
| 2 | Prisma 7 with the MariaDB driver adapter | Current Prisma; no Rust engine at runtime; works on shared hosts. | Prisma 5/6 (binary engine). |
| 3 | Reservation atomicity by a single conditional UPDATE (`AVAILABLE -> PENDING_SUPPLIER_CONFIRMATION`) inside a transaction | Exactly one caller can flip the row; no advisory locks, no Redis. Verified by tests with 8 concurrent attempts. | SELECT … FOR UPDATE; application mutex. |
| 4 | Availability model: supplier availability (sheet) and platform availability (holds/orders) are separate fields; the sheet never overrides a hold, order or sale recorded here; conflicts are logged for an operator | Brief's "sheet is not the source of truth for stock" rule. | Trust the sheet. |
| 5 | Missing rows are not deleted; withdrawn only after N (default 3) consecutive healthy syncs, or by an operator | Sheets are edited by hand; a transient blank row must not delist stock. | Delete on missing. |
| 6 | `change_seq` = microsecond-scale monotonic BigInt per write | Cheap, sortable cursor for `/gemstones/changes` without a separate outbox table. | Outbox table; updatedAt cursor (not monotonic under clock skew). |
| 7 | Pricing: markup percent on supplier price (default 35%), precedence NEGOTIATED › RETAILER › GEMSTONE › CATEGORY › GLOBAL, snapshot on every hold and order | Brief rule; avoids "35% margin" ambiguity (gross margin is ~25.93%). Rules carry a reason and are never edited, only superseded. | Margin-based; per-carat pricing. |
| 8 | Trade-only pricing on the public site (prices visible only to approved retailers) | Suppliers sell elsewhere; public prices would undercut them and expose the markup. **Owner decision pending**; toggle by rendering price in `Catalog`/`GemDetail` for anonymous users. | Public prices. |
| 9 | Hold TTL 48 h (PlatformSetting `holdTtlMinutes`), stale warn 2 h, block 4 h | Brief defaults; editable in DB without deploy. **Owner decision pending on TTL.** | 24 h. |
| 10 | Media copied to platform storage (`storage/media`, served by the app with immutable caching); `images.unoptimized` (no sharp) | cPanel host; avoids hotlinking supplier Drive links that expire; no native deps. | S3/R2 (add later: change `MEDIA_ROOT` write + `mediaUrl`). |
| 11 | Google Sheets via service account when configured, else public CSV export of view-only sheets | Zero-friction onboarding now; service account is the secure path and needs only an env var. | OAuth per supplier. |
| 12 | Brand tokens (name, tagline, colors, marks) from `src/config/brand.ts` / env; wordmark is live text | "Seylora" is provisional; rebrand without touching pages. | Baked-in brand. |
| 13 | Comparison page (`/nivoda-alternative`) exists but is `noindex`, unlinked, content withheld | Brief: publish only after verified, dated evidence and review. | Publish now. |
| 14 | Session cookies (14 d, httpOnly, sameSite=lax) with bcrypt passwords; API keys hashed (sha256), shown once; webhook secrets AES-GCM encrypted with `SESSION_SECRET` | Standard, no third-party auth. Password reset by admin until email is configured. | Auth.js; magic links. |
| 15 | `Terms`, `Privacy`, `Fulfillment` published as clearly labelled drafts, noindex | Needed for the apply flow; must be reviewed by counsel before trade starts. | Hide entirely. |
