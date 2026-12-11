# Implementation status

Last verified: 2026-09-22 (local sandbox: TypeScript clean, `next build` OK, 5/5 tests passing, all public routes 200, API smoke tests passing).

## Done and verified
- Data model (24 tables), Prisma 7 + MariaDB adapter, seed with DEMO supplier/retailer and fixture import.
- Sheet contract: 32 fixed columns, allowed values, publish blockers, XLSX/CSV template with dropdowns, notes and conditional formatting.
- Importer: Google Sheet (service account or CSV export) / CSV URL / fixture; header check, hash short-circuit, per-row validation and quarantine with field-level reasons, DEMO-SKU exclusion, upsert, diff, conflict logging against holds/orders, missing-row withdrawal after 3 healthy syncs, media import with type/size/SSRF checks.
- Availability: separate supplier vs platform state; atomic hold (tested with 8 concurrent attempts); supplier confirmation; expiry; order conversion; sync never overrides holds (tested).
- Pricing: rules with precedence, snapshots, SuperAdmin-only cost visibility, live calculator in admin.
- Public site: home (specimen ticket hero), 7 landing pages with facets and editorial content, gem detail with gallery, evidence labels, JSON-LD, sitemap, robots, for-retailers, for-suppliers, API docs, learn (3 articles), policies (drafts), apply forms, login.
- Admin: control room (exceptions first), feeds + run history + row issues, inventory with sheet-vs-normalized view, moderation (approve/reject/withdraw, media exception with reason, origin evidence), suppliers/retailers approval, holds, orders with status/tracking, pricing rules, audit log.
- Supplier: overview with rows-to-fix, sheet setup with validation preview and activation, listings, reservation confirmation.
- Retailer: catalog at account price, reserve from listing, reservations (place order / cancel), orders, developers (scoped keys shown once, webhooks with signing secret, test console, docs).
- API v1: gemstones list/changes/get/availability, reservations (POST/GET/DELETE, idempotent), orders (POST/GET/tracking, idempotent), webhook-endpoints, OpenAPI 3.1 JSON, structured errors with request ids, 120 req/min limiter.
- Worker: cron each minute (due feeds, hold expiry, webhook retries), job processing with HMAC-signed deliveries and backoff.

- Live CSV inventory feed (Dec 2026): one private link per approved retailer, `/feeds/<token>/inventory.csv`, built from the DB per request (60 s cache, 60 req/min), retailer price only, sold/withdrawn stones kept 7 days with qty 0, optional "full media only" (5 photos + video). Managed by SuperAdmin in Admin › Retailers (create, copy, new link, revoke, fetch stats). Tests: `tests/csv-feed.test.ts`.

## Partial
- Rate limiter is per-process memory (fine for one PM2 instance; move to DB or Redis if scaled out).
- Login attempt throttle is per-process memory.
- Email delivery: none. Application decisions and password resets are manual (runbook).
- `/nivoda-alternative`: placeholder, noindex, content withheld pending evidence review.
- Webhook dispatch payloads for `gemstone.updated` are emitted only on state transitions, not on every field edit.

## Not started
- Payments, invoicing, supplier payouts, shipping labels (Phase C/D).
- Multi-user organizations UI (memberships exist in the model; only the owner user is created by apply).
- Spinel and other gemstone types beyond the allowed list (add to `ALLOWED.gemstone_type`).

## Known caveats
- Fonts load from Google Fonts at runtime (system fallbacks defined); self-host later for full offline rendering.
- Migration SQL is generated on the server with `prisma migrate diff` at first deploy (sandbox could not download Prisma's schema engine); a drift check is part of the runbook.

## Owner decisions still open
- Public vs trade-only pricing (currently trade-only).
- Hold TTL (currently 48 h).
- Legal review of the draft terms, privacy and fulfilment pages before any real order.
