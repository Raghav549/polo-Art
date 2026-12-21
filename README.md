# Polo Art — Madhubani & Mithila art store

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · PostgreSQL (Drizzle ORM) · GSAP + ScrollTrigger · Motion for React · Zod.
The brand is a text-only wordmark ("Polo Art") — there is no logo or icon anywhere.

## Quick start

```bash
cp .env.example .env          # set DATABASE_URL at minimum
npm install
npx drizzle-kit push          # creates all tables (src/db/schema.ts)
npm run build && npm start    # first start seeds the owner account + demonstration catalogue
```

* **Admin sign-in:** `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env` (defaults `admin@poloart.local` / `PoloArt@2026` — change before going live). The owner account is created once, when no owner exists. Admin lives at `/admin` (server-side role checks, `noindex`).
* **Manual seed:** `npx tsx src/db/seed.ts` (idempotent). 
* **Demonstration content:** 27 sample artworks, 6 placeholder "Demo Studio" artist profiles, 19 collections, 5 journal articles and a `WELCOME10` coupon are inserted on first start. Artworks are *procedurally drawn SVG illustrations* (not photographs, not genuine handmade originals) and are labelled "Demo". Remove them in **Admin → Site content → Remove demonstration content**.

## What is implemented

| Area | Status |
| --- | --- |
| Storefront | Cinematic multi-slide hero (editable), story/stats (live data, never fabricated), collection showcase, heritage, featured + interior campaign, 6 draggable product rails, recently viewed, shop-by discovery + consent-based recommender, shoppable social gallery, reviews, newsletter, footer |
| Navigation | Transparent→ivory sticky header that hides on scroll-down, mega menu, predictive/typo-tolerant search with recent + real trending searches and keyboard navigation, animated counters, mobile drawer |
| Catalogue | `/shop` with URL-synced multi-select filters, chips, sorting, grid/editorial toggle, pagination; collections (styles + themes); artists; artwork detail with zoom/fullscreen, texture/framed/room views, PIN delivery estimate, JSON-LD (Product/Offer/Breadcrumb/Person/Article/FAQ/Organization) |
| Commerce | Persistent guest cart (localStorage) synced to account, coupons, gift cards, gift wrap, GST-inclusive pricing, PIN-zone shipping, COD, Razorpay, order tracking, invoices/packing slips (print → PDF), certificates with public verification URL |
| Inventory safety | `UPDATE … WHERE stock >= qty` inside a transaction + `CHECK (stock >= 0)`. Originals have max 1 unit. Online-payment orders reserve stock for 20 min; expired reservations are released by a background job; late payments re-reserve or are flagged `needs_refund`. Verified with 6 concurrent buyers → exactly one succeeds |
| Payments | Server-side Razorpay order creation, HMAC signature verification (`/api/payments/verify`), verified webhooks with event-id idempotency (`/api/webhooks/razorpay`), reconciliation, retry, refunds. A client callback alone never marks an order paid |
| Accounts | Email/password (scrypt), sessions (hashed tokens, httpOnly cookies), email verification, forgot/reset, saved addresses, order history, return/cancel requests, notifications, preferences, account deletion, support history, rate limiting |
| Commissions | 6-step brief, reference uploads, admin quotation, customer approve/revise/decline, progress updates with photos |
| Admin | Dashboard (real revenue/orders/AOV/inventory/best sellers/alerts), products (create/edit/duplicate/archive/delete/CSV import+export/drag-order images/scheduled publishing/SEO), orders (status, shipment/AWB, refunds, cancellation approval, bulk update), reviews moderation + replies, messages, commissions, customers & roles (owner-only), coupons, gift cards, newsletter broadcast + export, collections/artists/journal CRUD, hero/sections/contact/commerce settings, social gallery, audit log |
| Artist portal | Optional (toggle in settings). Approved artists submit works as drafts, see sales |
| Room preview | Browser-only photo upload, true-scale sizing from entered wall width, perspective, frame colour, download/save |

## Integrations & environment

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. Also accepts Vercel's `POSTGRES_URL`, `POSTGRES_PRISMA_URL`, and `POSTGRES_URL_NON_POOLING` names. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Enable online payments. Without them the option is shown as disabled and COD remains |
| `RAZORPAY_WEBHOOK_SECRET` | Verify webhooks. Point Razorpay to `https://YOUR_DOMAIN/api/webhooks/razorpay`, events `payment.captured`, `order.paid`, `payment.failed` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Send branded emails. Without a key emails are stored in `email_log` (visible in Admin → Site content) |
| `CRON_SECRET` | Lets an external scheduler call `GET /api/cron/maintenance` (reservation expiry + payment reconciliation). A 60-second in-process job also runs on long-lived Node servers |
| `UPLOAD_DIR` | Where uploaded images are stored (must be persistent storage) |
| `NEXT_PUBLIC_SITE_URL` | Canonical URLs, sitemap, emails |
| `COOKIE_SECURE=true` | Set when serving over HTTPS |
| `COMPANY_GSTIN` | Printed on invoices |
| `DATABASE_SSL` | `require` forces TLS when the URL has no `?sslmode=` parameter. TLS is enabled automatically for non-local hosts |
| `PGSSL_STRICT` | `true` verifies the database certificate against the system CA bundle |
| `PG_CONNECT_TIMEOUT_MS`, `PG_STATEMENT_TIMEOUT_MS`, `PG_POOL_MAX` | Bounds so an unreachable database fails in seconds instead of hanging a request |

## Deployment and verification

**First: open `/status`.** It is a live, credential-free self-check of the running deployment — database
reachability, schema completeness, row counts, which environment variables are present, and the exact next
step for anything that is missing. `/api/health` is the machine-readable equivalent (JSON, non-2xx when
unhealthy); it also renders as a readable page in a browser.

The storefront never shows a hosting platform's error page. If the database is unset, unreachable or not yet
migrated, the site renders a branded "reconnecting" screen (and `/status` still works, because that is exactly
when you need it). An unexpected exception is caught by `app/global-error.tsx`. Reads are fail-soft: a page
loses its data, not its response.

### Vercel checklist

1. **Project → Settings → Environment Variables**: add `DATABASE_URL` (the full `postgresql://…` string from
   Neon/Supabase/Vercel Postgres). Tick **Production** *and* **Preview** — they are separate scopes.
2. Add `ADMIN_PASSWORD` (and `ADMIN_EMAIL`), `NEXT_PUBLIC_SITE_URL` and `COOKIE_SECURE=true`.
3. **Redeploy.** Changing an environment variable does not rebuild an existing deployment; the old deployment
   keeps running with the old (missing) values.
4. Open `https://<your-domain>/status` and confirm every line is green. If the schema is missing, run
   `DATABASE_URL='postgresql://…' npm run db:push` locally against the production database, or redeploy with
   the variable present so `vercel-build` can push it.
5. Uploads need persistent storage: `/api/upload` returns a clear 503 on a serverless filesystem. Point
   `UPLOAD_DIR` at a mounted volume or replace the route with object storage.

`vercel-build` syncs the Drizzle schema when a database URL is visible to the build and then always runs
`next build`; a schema-sync failure is reported loudly instead of cancelling the deployment, so a
configuration mistake can no longer leave a project with no deployable build.

Any Node host with PostgreSQL works (Railway, Render, Fly.io, a VPS). For Vercel, add the PostgreSQL URL as `DATABASE_URL` (or one of the supported `POSTGRES_*` aliases) to every deployment environment you use, and set a strong `ADMIN_PASSWORD` before the first production start. The `vercel-build` script syncs the Drizzle schema with `drizzle-kit push` before building; it deliberately does not use `--force`, so potentially destructive schema changes stop for review instead of silently removing data. Check `/status` (or `/api/health`) after deployment: both report whether the database is configured, reachable and migrated without exposing credentials. For other hosts, run `npm run db:push`, then `npm run build && npm start`. On serverless hosts, schedule `/api/cron/maintenance` every minute and mount persistent storage (or replace `/api/upload` with S3/Supabase Storage). Back up PostgreSQL daily (`pg_dump`) and the upload directory.

## Honest limitations (not implemented — shown disabled or documented, never faked)

* **Backend choice:** this build uses PostgreSQL + Drizzle with first-party auth instead of Supabase (Auth/Storage/RLS). Authorization is enforced in server code.
* **Google sign-in, phone OTP, WhatsApp Business, Shiprocket/aggregator APIs, Instagram API sync, international payments:** not integrated. Shipping uses a complete manual AWB workflow; the social gallery is admin-managed.
* **PDF files:** invoices, packing slips and certificates are print-optimised pages (Print → Save as PDF), not server-generated PDFs.
* **Commission advance/balance payments** are collected per the quotation instructions and recorded by admin; they do not go through Razorpay.
* **Abandoned-cart emails, CMS drafts/preview, inventory-movement ledger, Row-Level Security, automated end-to-end test suite** are not included. Manual smoke tests performed: all routes, admin permissions, guest checkout, coupon, idempotent replay, 6-way concurrent purchase of a unique original, reservation expiry, late-payment re-reservation.
* **Rate limiting** is in-memory per instance — use Redis/Upstash behind multiple instances.
* **Legal pages** (privacy, terms, returns) are templates; have them reviewed. GST % is configurable — confirm the right rate for your products.
* Room/placeholder imagery (silk, pigments, paper, interior) is AI-generated stock for preview; replace with licensed photography and real artist portraits.
