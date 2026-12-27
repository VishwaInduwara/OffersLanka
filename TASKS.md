# OffersLanka — delivery checklist

Status: build complete for preview. Items marked ✓ are implemented and type-checked; see notes for verification gaps.

## Phase 1 — Foundation
- ✓ Brand config (`lib/brand.ts`), logo mark (price tag + "percent" cut + tea-leaf accent), wordmark
- ✓ Design tokens: light/dark palettes (royal blue primary, emerald savings, violet AI, amber warning, slate neutrals)
- ✓ Fonts: Manrope (display), Inter (body), Noto Sans Sinhala / Tamil (via `next/font`)
- ✓ App shell: sticky header, search, theme toggle (light/system/dark, persisted), language switcher, account menu, mobile sheet nav, footer
- ✓ PWA: manifest, generated PNG icons (192/512/maskable/apple), service worker with `/offline` fallback
- ✓ Security headers + report-only CSP in `next.config.mjs`

## Phase 2 — Database (Supabase)
- ✓ Schema: profiles, user_roles, banks, card_products, merchants, merchant_branches, categories, districts, cities, offers, offer_cards, offer_locations, offer_categories, installment_plans, favorites, recently_viewed, notifications, notification_preferences, push_subscriptions, offer_reports, merchant_submissions, contact_messages, source_registry, collection_jobs, collection_logs, extraction_results, offer_versions, audit_logs, application_settings, user_cards, user_preferences, user_category_preferences, user_merchant_preferences, user_locations
- ✓ RLS enabled on every table with owner policies, public-read policies for published offers/reference tables, staff/admin policies via `is_admin()` / `is_staff()`, security-definer helpers with pinned `search_path`
- ✓ Triggers: new-user profile + notification prefs, updated_at, offer version snapshots
- ✓ `search_offers` RPC (full-text + ILIKE + location/card/date/price filters, sort, pagination)
- ✓ `track_offer_view`, `toggle_favorite` (atomic, keeps save_count), `grant_role_by_email` (service_role only)
- ✓ Demo seed: 25 districts, 26 cities, 18 categories, 12 banks, 60 card products, 15 merchants + branches, 52 offers (active, expiring soon, upcoming, expired, cashback, installments, online-only, pending review), 6 installment plans, 3 sources
- ✓ Indexes: GIN search vector + trigram on title, end/start date, status, FKs

## Phase 3 — Auth & onboarding
- ✓ Email/password sign in, sign up, email confirmation flow, forgot/reset password (server actions, generic credential errors, actionable messages for unconfirmed/weak/rate-limited)
- ✓ `/auth/callback` code exchange; `/auth/error` page; protected-prefix redirects in `proxy.ts`
- ✓ 5-step onboarding wizard (profile/language → cards → location → interests → notification consent), persists to DB, syncs language cookie

## Phase 4 — Discovery
- ✓ Home: hero search, spotlight offer, stats, category tiles, personalised/featured, ending soon, weekend, installments, upcoming, trending, banks, merchants, latest, how-it-works, AI CTA, JSON-LD
- ✓ Explore: full filter panel (GET form, works without JS), active filter chips, sort select, pagination, share link, empty state
- ✓ Offer detail: header ticket, badges, save/compare/share/report, eligibility, redemption + promo code copy, installment plans, locations, terms, source & verification panel, savings/installment calculator, eligibility card, related offers, Offer JSON-LD
- ✓ Banks directory + bank hub, merchants directory + merchant hub with branches, categories directory + category pages
- ✓ Nearby: city + radius + geolocation, Leaflet/OSM map with divIcon markers, online offers list

## Phase 5 — User area
- ✓ Dashboard: stats, weighted recommendations with reasons, saved-ending-soon, notifications
- ✓ My cards (add/remove/preferred, eligibility count) · Saved offers (live/expired) · Notifications (read/all/delete)
- ✓ Profile (name, language, district/city) · Settings (preferences, notifications consent, theme, password change, JSON export, account deletion)

## Phase 6 — Tools
- ✓ Compare (up to 4, savings for amount, best value, full attribute table)
- ✓ Calculators (savings with cap/min-spend logic; installment 0%/flat/reducing + method comparison)
- ✓ Recommendation engine (savings 40, location 25, category 20, urgency 10, preferences 5)
- ✓ AI assistant: `/api/assistant` with 7 tools (search, details, reference data, my cards, compare, estimate, installment plans), rate limiting, deterministic keyword fallback when AI Gateway is unavailable

## Phase 7 — Admin & infrastructure
- ✓ Admin overview, offers list + status actions, offer create/edit form, reports, sources & jobs + extraction review, users & roles
- ✓ Offer approval/publish workflow with audit logs + version snapshots
- ✓ Collector pipeline: domain-allowlisted HTTPS fetcher (no redirects, size/time bounded), HTML + JSON adapters, AI extraction with heuristic fallback, duplicate suppression, pending-review queue
- ✓ Cron routes: `/api/cron/collect`, `/api/cron/notifications` (expiring saved offers, dedupe keys, optional Resend email); `vercel.json` schedules
- ✓ Push subscription storage route (web-push delivery deferred)
- ✓ Merchant portal (submissions → review queue) · Contact form (honeypot) · Help, privacy, terms, disclaimer
- ✓ Sitemap, robots, not-found, error boundary, loading skeleton

## Phase 8 — QA
- ✓ `tsc --noEmit` clean
- ✓ 45 Vitest unit tests passing (calculations incl. all 5 required scenarios, helpers, recommendations, collectors, search params)
- ✓ Manual route smoke checks (HTTP 200 for public routes, 307 redirects for protected routes)
- ✓ Browser verification (agent-browser, desktop 1280×900 + preview 496×614 dark): home (light/dark), explore with filters, offer detail + savings calculator (25% capped at Rs. 5,000 on Rs. 20,000), sign in → onboarding wizard → personalised dashboard (17 qualifying offers), save offer → saved list, compare tray → compare table (best value highlighted), AI assistant fallback answer with live offer links, installment calculator (flat 14% / 24 months), nearby Leaflet map (9 tiles, 33 markers), admin overview + extraction approve → publish
- ⚠ AI Gateway model calls fail in this workspace ("add a credit card to use free AI Gateway credit") → assistant and extraction automatically fall back to deterministic logic. Enable Gateway credit to activate model answers/AI extraction.
- ⚠ Email confirmation: built-in provider only delivers to project org addresses / ~2 per hour. Confirm test users via `update auth.users set email_confirmed_at = now() where email = '…'` (development only).
- ⚠ No Playwright e2e suite (unit tests + manual browser pass instead).

## Deferred / next steps
- Web-push delivery (VAPID keys + `web-push` sender) — storage + preferences in place
- Live source adapters per approved institution (fixtures currently demonstrate the pipeline)
- Admin UI for editing card-level eligibility (currently kind-level per bank), offer locations, and installment plans
- Bulk CSV import/export for offers
- Playwright end-to-end tests for signup → onboarding → save → compare → admin approval
- Real-time saved-offer price/term change alerts and search term highlighting

## Phase 9 — Real-world data integration (done)

- ✓ Daily collection scheduled at `30 0 * * *` UTC → 06:00 Asia/Colombo (`vercel.json`); `/api/cron/collect` runs the
  shared `runScheduledCollection()` pipeline for active, approved **real** sources only (demo fixtures skipped in production).
- ✓ Manual **Sync now** button for admins on `/admin/sources` (admin-only server action, audit-logged, shows result toast
  and the last successful update timestamp).
- ✓ Live source: Commercial Bank of Sri Lanka *Rewards & Promotions* (`combank_rewards` adapter, domain-allowlisted
  `combank.lk`, approved public page). First sync: 100 candidates → 45 verified offers published, 23 queued for review;
  repeat syncs refresh all 45 in place and skip duplicates.
- ✓ Real-source publishing: validated new offers are auto-verified and published with `source_id`, card eligibility,
  category and an `extraction_results` audit row; uncertain rows queue for review; ended offers expire automatically.
- ✓ Failure safety: sync failure touches only job/source status — previously verified offers stay live; UI shows the last
  successful update time plus a warning banner and "showing previously verified offers" note when failing/stale (>26 h).
- ✓ Fictional demo offers are hidden from every public surface in production and once real verified offers exist
  (`hideDemoData()` + `search_offers(p_exclude_demo)`), and demo merchants/footer notice disappear accordingly. Admin views
  still see flagged demo rows. Saved/compare lists drop demo entries.
- ✓ Simplification: Explore keeps only Keyword / Bank / Category / District visible (advanced filters, card type, validity
  and quick filters live under the optional “More filters” disclosure); home hero quick picks and the 3-step explainer now
  match the real search → compare verified → confirm on official source flow.
- ✓ Migrations: `0004_real_source_sync.sql` (source provenance columns, adapter key, demo-excluding RPC, ComBank source),
  `0005_sync_status_function.sql` (public `get_sync_status()` aggregate), `0006_backfill_real_merchant_categories.sql`.
- ✓ Tests: 58 Vitest tests passing (incl. ComBank adapter, date parsing, merchant inference, sync freshness); `tsc --noEmit` clean.
- ✓ Browser QA: home / explore filters / offer detail / merchants with genuine offers; admin Sync now toast + timestamp;
  simulated 404 sync failure shows warning banner and keeps offers; recovery sync clears the banner.
