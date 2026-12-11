# Runbook: seyloragems.com on server2 (cPanel, MariaDB, PM2)

## Layout on the server
- App: `/home/mysrilankatouris/seylora-app` (outside any docroot)
- Media: `/home/mysrilankatouris/seylora-app/storage/media` (served by the app at `/media/*`)
- Docroot for the domain: `/home/mysrilankatouris/seyloragems.com` (only `.htaccess`, `.well-known`)
- PM2 processes: `seylora-web` (port 3040) and `seylora-worker`
- Database: `mysrilankatouris_seylora` / user `mysrilankatouris_seylora`

## First deployment
```bash
cd /home/mysrilankatouris/seylora-app
cp .env.example .env && nano .env        # DATABASE_URL, SESSION_SECRET (openssl rand -base64 32), MEDIA_ROOT, SEED_ADMIN_*
npm ci
# Create the initial migration from the schema (server can reach binaries.prisma.sh):
mkdir -p prisma/migrations/0_init
npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script > prisma/migrations/0_init/migration.sql
npx prisma migrate deploy
npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema prisma/schema.prisma --exit-code   # 0 = no drift
npm run db:seed                            # prints SuperAdmin password once; store it in a password manager
npm run build
pm2 start ecosystem.config.cjs && pm2 save
```
Docroot `.htaccess` (proxy to the Node app, https + non-www redirect, AutoSSL passthrough):
```apache
RewriteEngine On
RewriteCond %{REQUEST_URI} !^/\.well-known/
RewriteCond %{HTTPS} !=on [OR]
RewriteCond %{HTTP_HOST} ^www\. [NC]
RewriteRule ^(.*)$ https://seyloragems.com/$1 [R=301,L]
RewriteCond %{REQUEST_URI} !^/\.well-known/
RewriteRule ^(.*)$ http://127.0.0.1:3040/$1 [P,L]
```
Then run AutoSSL for the domain in cPanel.

## Updating
```bash
cd /home/mysrilankatouris/seylora-app
tar xzf /path/to/seylora-src.tgz --strip-components=1   # or git pull
npm ci && npx prisma migrate deploy && npm run build
pm2 reload seylora-web && pm2 restart seylora-worker
```
Schema changes: create the migration in development (`prisma migrate dev`) or with `migrate diff --from-schema-datasource … --to-schema …` on the server; commit the SQL; never edit the DB by hand.

## Daily checks (admin control room shows the same)
- Feed health: any feed with last success > 2 h shows a warning, > 4 h blocks reservations for that supplier.
- Rows needing fixes: quarantined rows with reasons; suppliers see them too.
- Reservations pending supplier confirmation and their expiry (default 48 h).
- Stock conflicts: sheet says SOLD/WITHDRAWN while a hold or order exists (never auto-resolved).

## Common operations
- Re-run a feed: Admin › Feeds › Sync now, or `pm2 logs seylora-worker` to watch the hourly run.
- Rotate an API key: retailer revokes and creates a new one under Developers; keys are hashed, cannot be recovered.
- Reset a password: no email delivery yet; run in the app dir  
  `npx tsx -r dotenv/config -e "import {db} from './src/lib/db';import bcrypt from 'bcryptjs';db.user.update({where:{email:'x@y.z'},data:{passwordHash:bcrypt.hashSync('NEWPASS',12)}}).then(()=>process.exit())"`
- Change the default markup: Admin › Pricing › new GLOBAL rule (logs reason; old rule deactivated; existing holds/orders keep their snapshot).
- Google service account: set `GOOGLE_SERVICE_ACCOUNT_JSON` in `.env`, `pm2 restart all`; suppliers then share sheets with that email (Viewer).

## Backups
- DB: cPanel backup or `mysqldump mysrilankatouris_seylora | gzip > seylora-$(date +%F).sql.gz` nightly via cron.
- Media: `storage/media` is the only file state; include it in backups.

## Logs
`pm2 logs seylora-web`, `pm2 logs seylora-worker`. API errors carry `x-request-id`; search logs for it.

## Inbox (hello@)

- Mail for hello@seyloragems.com is piped by a cPanel forwarder to `bin/mail-in.sh` -> `bin/mail-in.cjs`, which keeps a raw
  copy in `storage/mail/raw/` and POSTs it to `/api/inbound/pipe` on localhost (header `x-mail-pipe-secret` = `MAIL_PIPE_SECRET` in .env).
- Admin > Inbox lists conversations; replies go out through Postmark from the Reply-to address in Settings, threaded.
- Logs: `logs/mail-in.log`. If the web app is down the pipe exits 75 and Exim retries delivery later.
- Forwarder: `uapi --user=mysrilankatouris Email add_forwarder domain=seyloragems.com email=hello fwdopt=pipe pipefwd=seylora-app/bin/mail-in.sh`

## Retailer CSV feed

- Admin › Retailers › CSV feed column (SuperAdmin): Create CSV feed link, Copy, New link (old link stops at once), Revoke (link returns 410).
- Link format: `https://seyloragems.com/feeds/sey_feed_…/inventory.csv`. Built from the database on each fetch (cached 60 s per retailer, 60 fetches/min limit).
- Freshness: reservations and sales show on the next fetch; supplier sheet edits show after the hourly sync (or Sync now).
- Contents: retailer-safe fields and the retailer's own price only. Never supplier cost, supplier name or supplier SKU.
- "Full media only" (default on): lists only stones with 5 approved photos and an approved video. Off = same stones as the public catalog.
- Sold, ordered, withdrawn stones stay 7 days as `status` sold/unavailable with `quantity` 0 so importers mark them out of stock.
- The token is an `ApiCredential` with scope `feed:csv` (not usable on /api/v1); options and fetch stats live in `PlatformSetting` `csvFeed:<credentialId>`. No schema change.
