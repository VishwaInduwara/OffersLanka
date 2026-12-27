# OffersLanka — Sri Lanka's card offer finder

A production-minded Next.js 16 application that helps Sri Lankan cardholders discover, compare and track credit/debit
card promotions: discounts, cashback and installment plans. Built with Supabase (Postgres + Auth + RLS), Tailwind CSS v4,
the Vercel AI SDK, Leaflet and Vitest.

> **Demo data notice:** offers, merchants, installment plans and fixture sources flagged `is_demo` are fictional samples
> created for this preview. They are labelled "Demo data" throughout the UI and are not real promotions.

## Features

**Discovery**
- Home page with hero search, spotlight offer, trending/ending-soon/weekend/installment/upcoming/latest sections.
- `/explore` with keyword search (Postgres full-text + trigram ILIKE), filters for bank, category, card type/network,
  offer type, minimum discount, budget, district/city, validity, expiring window, verified-only, online-only and
  "only offers my cards qualify for"; six sort orders and shareable/paginated URLs.
- Offer pages with terms, eligible cards, locations, installment plans, source/verification panel, report dialog,
  a live savings + installment calculator, personalised eligibility and related offers.
- Directories for banks (`/banks`), merchants (`/merchants`), categories (`/categories`) and `/nearby` with a Leaflet
  map (OpenStreetMap tiles), radius filter and browser geolocation.

**Personal tools**
- Auth (email + password, confirmation, password reset), 5-step onboarding wizard (name/language, cards, location,
  interests, notifications).
- Dashboard with summary stats, weighted recommendations (with "why this match" reasons), saved offers ending soon and
  notifications.
- My cards (add/remove/preferred card, eligibility count), saved offers, notifications (mark read/all, delete),
  profile, settings (preferences, notification consent, theme, password, JSON data export, account deletion).
- `/compare` (up to 4 offers, recalculated savings for a purchase amount, best-value highlight), `/calculator`
  (savings + installment tabs, method comparison) and `/assistant` (AI chat with tool calls).

**Operations**
- `/admin` console: overview stats, offer approval/publishing, full offer create/edit form (audit-logged with version
  snapshots via DB trigger), user reports, source registry, extraction review queue, job history, role management.
- `/merchant` portal for merchant-submitted promotions (pending review).
- Collection pipeline: source registry with permission flag, SSRF-guarded fetcher, HTML (cheerio) and JSON adapters,
  AI-structured extraction with deterministic heuristic fallback, review queue; cron routes `/api/cron/collect` and
  `/api/cron/notifications` (expiring saved offers → in-app notifications + optional Resend email, idempotent via
  `dedupe_key`).

**Platform**
- PWA: manifest, generated icons, service worker (offline fallback page, static asset cache).
- i18n for English / Sinhala / Tamil UI strings with a cookie-persisted language switcher.
- SEO: metadata per route, JSON-LD (WebSite + Offer), sitemap, robots, Open Graph.
- Security: RLS on every table, server-side authorization for all mutations, security headers + report-only CSP in
  `next.config.mjs`, auth calls routed through server actions with generic credential errors.
- Design system: Manrope + Inter (+ Noto Sans Sinhala/Tamil), royal blue / emerald / violet-AI / amber-warning tokens,
  light & dark themes, "voucher ticket" offer cards.

## Tech stack

Next.js 16 (App Router, proxy.ts) · React 19 · TypeScript (strict) · Tailwind CSS v4 · Supabase SSR (`@supabase/ssr`) ·
Zod · React Hook Form resolvers · AI SDK (`ai`, `@ai-sdk/react`) via Vercel AI Gateway · Resend · Leaflet / react-leaflet ·
cheerio · Recharts · lucide-react · sonner · Vitest.

## Getting started

```bash
pnpm install
cp .env.example .env.development.local   # fill in values (v0/Supabase integration injects most)
pnpm run db:sql supabase/migrations/0001_init.sql
pnpm run db:sql supabase/migrations/0002_search_offers.sql
pnpm run db:sql supabase/migrations/0003_engagement_functions.sql
pnpm run db:seed      # demo data (safe to re-run; wipes only demo offers/merchants)
pnpm run dev
```

After applying migrations on an existing database, reload the Supabase API schema cache so new RPCs are visible:
`NOTIFY pgrst, 'reload schema';` (or restart the Supabase API).

Scripts: `dev`, `build`, `start`, `typecheck`, `test`, `db:sql <file>`, `db:seed`, `icons`.

### Environment variables

See `.env.example`. Supabase values are injected by the integration. AI Gateway authentication is zero-config on
Vercel/v0 previews; optional `ASSISTANT_MODEL`/`EXTRACTION_MODEL` override the model. `RESEND_API_KEY` enables email
alerts, `CRON_SECRET` protects cron routes.

### Making yourself an admin (development only)

1. Register in the app and confirm your email.
2. Run: `select public.grant_role_by_email('you@example.com', 'admin');` (function is executable only by
   `service_role`) or insert into `user_roles` as `service_role`.
3. Roles are enforced by RLS (`public.is_admin()`, `public.is_staff()`); users can never assign themselves roles.

## Architecture

```
app/
  (account)/           authenticated area with sidebar (dashboard, my-cards, saved, notifications, profile, settings, merchant)
  admin/               staff console (layout guards with requireStaff)
  api/assistant        AI chat route (streamText + tools, heuristic fallback when Gateway is unavailable)
  api/account/export   JSON data export
  api/cron/*           scheduled collection + notifications
  api/push/subscribe   web-push subscription storage
  auth/callback        Supabase code → session exchange (v0 redirect proxy target)
  actions/             server actions (auth, onboarding, cards, favorites, notifications, profile, admin, reports, contact, merchant)
  explore, offers/[slug], banks, merchants, categories, nearby, compare, calculator, assistant, help, contact, legal pages
components/            feature components (offer cards, filters, calculators, compare table, map, admin controls, ...)
lib/
  data/                server-side Supabase queries (offers, reference data, account, admin)
  collectors/          source adapters, fixtures, AI/heuristic extraction, job runner
  ai/                  gateway availability probe + deterministic assistant fallback
  supabase/            browser, server and proxy (session refresh) clients
  calculations.ts      pure discount + installment math (unit tested)
  recommendations.ts   weighted scoring engine (unit tested)
  search-params.ts     URL ⇄ filter mapping (unit tested)
supabase/migrations/   SQL schema, RLS policies, search RPC, engagement functions
supabase/seed/         demo seed script
tests/                 Vitest unit tests
```

Key database pieces:
- `0001_init.sql` — 25 districts, all tables, RLS policies, grants, triggers (offer version history, new-user profile).
- `0002_search_offers.sql` — single-statement `search_offers(...)` RPC (security invoker, so published-only RLS
  applies) powering Explore and the assistant tools.
- `0003_engagement_functions.sql` — `track_offer_view`, `toggle_favorite` (keeps `save_count` in sync), admin grant helper.

## Testing

```bash
pnpm run typecheck
pnpm run test   # 45 unit tests: discount/installment math, offer helpers, recommendations, collectors, URL params
```

## Limitations & next steps

See `TASKS.md` for the shipped checklist and known gaps (e.g. web-push delivery needs VAPID keys; card-product
directory is seeded sample data; collectors ship demo fixtures rather than live bank scrapers until written
permission is registered).
