# Seylora · Gemstone Supply Network

B2B sourcing platform: Sri Lankan sapphire and ruby suppliers list inventory in a standard Google Sheet; the platform validates, hosts media, prices with a documented markup, and distributes to verified retailers through a portal and REST API with atomic reservations.

Stack: Next.js 14 (App Router, server actions), Prisma 7 + MariaDB/MySQL, PM2 (web + worker). No Redis, no external queue. See `DECISIONS.md`.

## Quick start (local)

```bash
cp .env.example .env            # set DATABASE_URL, SESSION_SECRET
npm ci
npx prisma migrate deploy       # or: npx prisma migrate dev (needs a shadow DB)
npm run db:seed                 # SuperAdmin + DEMO supplier/retailer + fixture import
npm run template                # regenerates public/downloads/inventory-template.xlsx
npm run build && npm start      # web on :3040
npm run worker                  # cron + job queue in a second process
npm test                        # pricing + reservation/sync integration tests (needs seeded DB)
```

Demo logins are printed by the seed. All demo records are prefixed `DEMO` and never imported from real sheets.

## Layout

- `prisma/schema.prisma` canonical data model · `prisma/seed.ts`
- `src/lib/feeds/` sheet contract, adapters (Google Sheets / CSV / fixture), importer
- `src/lib/inventory.ts` atomic holds, confirmation, orders · `src/lib/pricing.ts` markup rules and snapshots
- `src/lib/serialize.ts` the only retailer-facing gemstone serializer (never exposes supplier cost)
- `src/app/(marketing)` public site · `src/app/admin` · `src/app/supplier` · `src/app/retailer` · `src/app/api/v1`
- `src/worker.ts` hourly feed sync, hold expiry, media import, webhook dispatch
- `docs/RUNBOOK.md` deployment and operations · `IMPLEMENTATION_STATUS.md` · `DECISIONS.md`
