-- OffersLanka core schema
-- Extensions
create extension if not exists pg_trgm;

-- Enums
do $$ begin
  create type public.app_role as enum ('merchant', 'moderator', 'admin');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.card_kind as enum ('credit', 'debit', 'prepaid');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.card_network as enum ('visa', 'mastercard', 'amex', 'other');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.discount_type as enum ('percentage', 'fixed', 'cashback', 'installment');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.offer_status as enum ('draft', 'pending_review', 'published', 'rejected', 'expired', 'archived');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.verification_status as enum ('unverified', 'verified');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.interest_method as enum ('zero', 'flat', 'reducing');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.job_status as enum ('queued', 'running', 'succeeded', 'failed', 'skipped');
exception when duplicate_object then null; end $$;

-- Updated-at helper
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================
-- Reference / geography
-- ============================================================
create table if not exists public.districts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique
);

create table if not exists public.cities (
  id uuid primary key default gen_random_uuid(),
  district_id uuid not null references public.districts(id) on delete cascade,
  slug text not null unique,
  name text not null,
  latitude numeric(9,6),
  longitude numeric(9,6)
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  name_si text,
  name_ta text,
  icon text,
  sort_order int not null default 0
);

-- ============================================================
-- Banks & card products
-- ============================================================
create table if not exists public.banks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  short_name text not null,
  website text,
  accent_color text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.card_products (
  id uuid primary key default gen_random_uuid(),
  bank_id uuid not null references public.banks(id) on delete cascade,
  slug text not null unique,
  name text not null,
  kind public.card_kind not null,
  network public.card_network not null default 'other',
  tier text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists card_products_bank_idx on public.card_products(bank_id);

-- ============================================================
-- Merchants
-- ============================================================
create table if not exists public.merchants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  website text,
  image_url text,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists merchants_category_idx on public.merchants(category_id);

create table if not exists public.merchant_branches (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  name text not null,
  city_id uuid references public.cities(id) on delete set null,
  district_id uuid references public.districts(id) on delete set null,
  address text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  is_active boolean not null default true
);
create index if not exists merchant_branches_merchant_idx on public.merchant_branches(merchant_id);

-- ============================================================
-- Profiles & user data
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'si', 'ta')),
  city_id uuid references public.cities(id) on delete set null,
  district_id uuid references public.districts(id) on delete set null,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create table if not exists public.user_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  card_product_id uuid not null references public.card_products(id) on delete cascade,
  is_preferred boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, card_product_id)
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  shopping_budget numeric(12,2) check (shopping_budget is null or shopping_budget >= 0),
  preferred_radius_km int check (preferred_radius_km is null or preferred_radius_km in (1, 5, 10, 25, 50)),
  discount_types text[] not null default '{}',
  email_notifications boolean not null default false,
  push_notifications boolean not null default false,
  notification_frequency text not null default 'daily' check (notification_frequency in ('instant', 'daily', 'weekly')),
  quiet_hours_start time,
  quiet_hours_end time,
  consent_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.user_category_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (user_id, category_id)
);

create table if not exists public.user_merchant_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  primary key (user_id, merchant_id)
);

create table if not exists public.user_locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text,
  city_id uuid references public.cities(id) on delete set null,
  district_id uuid references public.districts(id) on delete set null,
  latitude numeric(9,6),
  longitude numeric(9,6),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Offers
-- ============================================================
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  bank_id uuid references public.banks(id) on delete set null,
  discount_type public.discount_type not null default 'percentage',
  discount_percent numeric(5,2) check (discount_percent is null or (discount_percent > 0 and discount_percent <= 100)),
  fixed_amount numeric(12,2) check (fixed_amount is null or fixed_amount >= 0),
  cashback_amount numeric(12,2) check (cashback_amount is null or cashback_amount >= 0),
  max_discount numeric(12,2) check (max_discount is null or max_discount > 0),
  min_purchase numeric(12,2) not null default 0 check (min_purchase >= 0),
  start_date date not null,
  end_date date not null,
  valid_weekdays smallint[] not null default '{0,1,2,3,4,5,6}',
  valid_from time,
  valid_to time,
  online_only boolean not null default false,
  promo_code text,
  terms text,
  redemption_instructions text,
  source_url text,
  status public.offer_status not null default 'pending_review',
  verification_status public.verification_status not null default 'unverified',
  verified_at timestamptz,
  last_checked_at timestamptz,
  is_demo boolean not null default true,
  is_featured boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  view_count int not null default 0,
  save_count int not null default 0,
  search_vector tsvector generated always as (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(promo_code, ''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date),
  check (cardinality(valid_weekdays) > 0)
);
create index if not exists offers_end_date_idx on public.offers(end_date);
create index if not exists offers_start_date_idx on public.offers(start_date);
create index if not exists offers_status_idx on public.offers(status);
create index if not exists offers_merchant_idx on public.offers(merchant_id);
create index if not exists offers_bank_idx on public.offers(bank_id);
create index if not exists offers_search_idx on public.offers using gin(search_vector);
create index if not exists offers_title_trgm_idx on public.offers using gin(title gin_trgm_ops);
create index if not exists offers_discount_idx on public.offers(discount_type, discount_percent);

create table if not exists public.offer_cards (
  offer_id uuid not null references public.offers(id) on delete cascade,
  card_product_id uuid not null references public.card_products(id) on delete cascade,
  primary key (offer_id, card_product_id)
);

create table if not exists public.offer_locations (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers(id) on delete cascade,
  branch_id uuid references public.merchant_branches(id) on delete cascade,
  city_id uuid references public.cities(id) on delete cascade,
  district_id uuid references public.districts(id) on delete cascade,
  is_excluded boolean not null default false,
  check (branch_id is not null or city_id is not null or district_id is not null)
);
create index if not exists offer_locations_offer_idx on public.offer_locations(offer_id);
create index if not exists offer_locations_district_idx on public.offer_locations(district_id);
create index if not exists offer_locations_city_idx on public.offer_locations(city_id);

create table if not exists public.offer_categories (
  offer_id uuid not null references public.offers(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (offer_id, category_id)
);

create table if not exists public.installment_plans (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid references public.offers(id) on delete cascade,
  bank_id uuid not null references public.banks(id) on delete cascade,
  merchant_id uuid references public.merchants(id) on delete set null,
  title text not null,
  min_amount numeric(12,2) not null default 0,
  interest_method public.interest_method not null default 'zero',
  annual_rate numeric(6,3) not null default 0 check (annual_rate >= 0),
  months int[] not null default '{3,6,12}',
  processing_fee numeric(12,2),
  fee_note text,
  amount_basis text not null default 'original' check (amount_basis in ('original', 'charged')),
  source_url text,
  terms text,
  is_demo boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists installment_plans_offer_idx on public.installment_plans(offer_id);

-- ============================================================
-- User engagement
-- ============================================================
create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  offer_id uuid not null references public.offers(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, offer_id)
);

create table if not exists public.recently_viewed (
  user_id uuid not null references auth.users(id) on delete cascade,
  offer_id uuid not null references public.offers(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (user_id, offer_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  link text,
  dedupe_key text unique,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create table if not exists public.offer_reports (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.merchant_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  merchant_id uuid references public.merchants(id) on delete set null,
  title text not null,
  description text,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending_review' check (status in ('pending_review', 'approved', 'rejected')),
  review_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null default now()
);

-- ============================================================
-- Collection, extraction, auditing
-- ============================================================
create table if not exists public.source_registry (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  institution text,
  url text not null,
  allowed_domain text not null,
  source_type text not null default 'html' check (source_type in ('api', 'json', 'rss', 'html', 'merchant', 'csv', 'pdf', 'image')),
  permission_status text not null default 'pending' check (permission_status in ('pending', 'approved', 'revoked')),
  collection_method text,
  schedule text not null default 'daily',
  is_active boolean not null default false,
  last_success_at timestamptz,
  last_attempted_at timestamptz,
  status text not null default 'idle' check (status in ('idle', 'healthy', 'degraded', 'failing')),
  error_message text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.collection_jobs (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references public.source_registry(id) on delete cascade,
  status public.job_status not null default 'queued',
  started_at timestamptz,
  finished_at timestamptz,
  stats jsonb not null default '{}'::jsonb,
  error_message text,
  triggered_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists collection_jobs_source_idx on public.collection_jobs(source_id);

create table if not exists public.collection_logs (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.collection_jobs(id) on delete cascade,
  level text not null default 'info',
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.extraction_results (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references public.source_registry(id) on delete set null,
  job_id uuid references public.collection_jobs(id) on delete set null,
  offer_id uuid references public.offers(id) on delete set null,
  extracted jsonb not null default '{}'::jsonb,
  confidence numeric(4,3),
  status text not null default 'pending_review' check (status in ('pending_review', 'approved', 'rejected')),
  review_notes text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.offer_versions (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers(id) on delete cascade,
  snapshot jsonb not null,
  change_type text not null default 'update',
  changed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists offer_versions_offer_idx on public.offer_versions(offer_id, created_at desc);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_created_idx on public.audit_logs(created_at desc);

create table if not exists public.application_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ============================================================
-- Triggers
-- ============================================================
drop trigger if exists banks_updated_at on public.banks;
create trigger banks_updated_at before update on public.banks for each row execute function public.set_updated_at();
drop trigger if exists card_products_updated_at on public.card_products;
create trigger card_products_updated_at before update on public.card_products for each row execute function public.set_updated_at();
drop trigger if exists merchants_updated_at on public.merchants;
create trigger merchants_updated_at before update on public.merchants for each row execute function public.set_updated_at();
drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists offers_updated_at on public.offers;
create trigger offers_updated_at before update on public.offers for each row execute function public.set_updated_at();
drop trigger if exists installment_plans_updated_at on public.installment_plans;
create trigger installment_plans_updated_at before update on public.installment_plans for each row execute function public.set_updated_at();
drop trigger if exists source_registry_updated_at on public.source_registry;
create trigger source_registry_updated_at before update on public.source_registry for each row execute function public.set_updated_at();
drop trigger if exists merchant_submissions_updated_at on public.merchant_submissions;
create trigger merchant_submissions_updated_at before update on public.merchant_submissions for each row execute function public.set_updated_at();

-- Offer version history: snapshot the previous row whenever substantive fields change
create or replace function public.record_offer_version()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  old_core jsonb;
  new_core jsonb;
begin
  old_core := to_jsonb(old) - 'view_count' - 'save_count' - 'updated_at' - 'search_vector';
  new_core := to_jsonb(new) - 'view_count' - 'save_count' - 'updated_at' - 'search_vector';
  if old_core is distinct from new_core then
    insert into public.offer_versions (offer_id, snapshot, change_type)
    values (old.id, old_core, case when old.status is distinct from new.status then 'status_change' else 'update' end);
  end if;
  return new;
end;
$$;
drop trigger if exists offers_version_history on public.offers;
create trigger offers_version_history after update on public.offers for each row execute function public.record_offer_version();

-- ============================================================
-- Role helpers
-- ============================================================
create or replace function public.has_role(uid uuid, wanted public.app_role)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles r where r.user_id = uid and r.role = wanted
  );
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_role(auth.uid(), 'admin'::public.app_role);
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_role(auth.uid(), 'admin'::public.app_role)
      or public.has_role(auth.uid(), 'moderator'::public.app_role);
$$;

revoke all on function public.has_role(uuid, public.app_role) from public;
revoke all on function public.is_admin() from public;
revoke all on function public.is_staff() from public;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.is_staff() to authenticated, service_role;

-- New auth user -> profile row
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, preferred_language)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1)),
    'en'
  )
  on conflict (id) do nothing;
  insert into public.notification_preferences (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Notification preferences table (kept separate from general prefs for RLS clarity)
create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email_enabled boolean not null default false,
  push_enabled boolean not null default false,
  frequency text not null default 'weekly' check (frequency in ('instant', 'daily', 'weekly')),
  quiet_hours_start time,
  quiet_hours_end time,
  consent_at timestamptz,
  updated_at timestamptz not null default now()
);

-- Keep notification_preferences in sync if created later via onboarding
create or replace function public.ensure_notification_preferences()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notification_preferences (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;
drop trigger if exists profiles_notification_prefs on public.profiles;
create trigger profiles_notification_prefs after insert on public.profiles for each row execute function public.ensure_notification_preferences();

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.districts enable row level security;
alter table public.cities enable row level security;
alter table public.categories enable row level security;
alter table public.banks enable row level security;
alter table public.card_products enable row level security;
alter table public.merchants enable row level security;
alter table public.merchant_branches enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_cards enable row level security;
alter table public.user_preferences enable row level security;
alter table public.user_category_preferences enable row level security;
alter table public.user_merchant_preferences enable row level security;
alter table public.user_locations enable row level security;
alter table public.offers enable row level security;
alter table public.offer_cards enable row level security;
alter table public.offer_locations enable row level security;
alter table public.offer_categories enable row level security;
alter table public.installment_plans enable row level security;
alter table public.favorites enable row level security;
alter table public.recently_viewed enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.offer_reports enable row level security;
alter table public.merchant_submissions enable row level security;
alter table public.contact_messages enable row level security;
alter table public.source_registry enable row level security;
alter table public.collection_jobs enable row level security;
alter table public.collection_logs enable row level security;
alter table public.extraction_results enable row level security;
alter table public.offer_versions enable row level security;
alter table public.audit_logs enable row level security;
alter table public.application_settings enable row level security;

-- Reference tables: public read, staff write
create policy "districts_public_read" on public.districts for select to anon, authenticated using (true);
create policy "districts_staff_write" on public.districts for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "cities_public_read" on public.cities for select to anon, authenticated using (true);
create policy "cities_staff_write" on public.cities for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "categories_public_read" on public.categories for select to anon, authenticated using (true);
create policy "categories_staff_write" on public.categories for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "banks_public_read" on public.banks for select to anon, authenticated using (true);
create policy "banks_staff_write" on public.banks for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "card_products_public_read" on public.card_products for select to anon, authenticated using (true);
create policy "card_products_staff_write" on public.card_products for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "merchants_public_read" on public.merchants for select to anon, authenticated using (true);
create policy "merchants_staff_write" on public.merchants for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "merchant_branches_public_read" on public.merchant_branches for select to anon, authenticated using (true);
create policy "merchant_branches_staff_write" on public.merchant_branches for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Public read of published offers + their children
create policy "offers_public_read" on public.offers for select to anon, authenticated using (status = 'published');
create policy "offers_staff_write" on public.offers for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "offer_cards_public_read" on public.offer_cards for select to anon, authenticated
  using (exists (select 1 from public.offers o where o.id = offer_id and o.status = 'published'));
create policy "offer_cards_staff_write" on public.offer_cards for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "offer_locations_public_read" on public.offer_locations for select to anon, authenticated
  using (exists (select 1 from public.offers o where o.id = offer_id and o.status = 'published'));
create policy "offer_locations_staff_write" on public.offer_locations for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "offer_categories_public_read" on public.offer_categories for select to anon, authenticated
  using (exists (select 1 from public.offers o where o.id = offer_id and o.status = 'published'));
create policy "offer_categories_staff_write" on public.offer_categories for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "installment_plans_public_read" on public.installment_plans for select to anon, authenticated using (is_active);
create policy "installment_plans_staff_write" on public.installment_plans for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Profiles: own row, staff read all
create policy "profiles_select_own" on public.profiles for select to authenticated using (auth.uid() = id or public.is_staff());
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_delete_own" on public.profiles for delete to authenticated using (auth.uid() = id);

-- Roles: users see their own; only admins manage
create policy "user_roles_select_own" on public.user_roles for select to authenticated using (auth.uid() = user_id or public.is_admin());
create policy "user_roles_admin_write" on public.user_roles for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Cards
create policy "user_cards_own" on public.user_cards for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- Preferences
create policy "user_preferences_own" on public.user_preferences for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "user_category_preferences_own" on public.user_category_preferences for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "user_merchant_preferences_own" on public.user_merchant_preferences for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "user_locations_own" on public.user_locations for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- Saved / viewed
create policy "favorites_own" on public.favorites for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "recently_viewed_own" on public.recently_viewed for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- Notifications
create policy "notifications_own" on public.notifications for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notification_preferences_own" on public.notification_preferences for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "push_subscriptions_own" on public.push_subscriptions for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Reports: anyone may submit; staff read/manage
create policy "offer_reports_insert_any" on public.offer_reports for insert to anon, authenticated with check (true);
create policy "offer_reports_staff_read" on public.offer_reports for select to authenticated using (public.is_staff() or auth.uid() = user_id);
create policy "offer_reports_staff_update" on public.offer_reports for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- Contact form
create policy "contact_messages_insert_any" on public.contact_messages for insert to anon, authenticated with check (true);
create policy "contact_messages_staff_all" on public.contact_messages for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Merchant submissions
create policy "merchant_submissions_insert_own" on public.merchant_submissions for insert to authenticated with check (auth.uid() = user_id);
create policy "merchant_submissions_read_own" on public.merchant_submissions for select to authenticated using (auth.uid() = user_id or public.is_staff());
create policy "merchant_submissions_staff_update" on public.merchant_submissions for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- Collection infrastructure: staff only
create policy "source_registry_staff_all" on public.source_registry for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "collection_jobs_staff_all" on public.collection_jobs for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "collection_logs_staff_read" on public.collection_logs for select to authenticated using (public.is_staff());
create policy "extraction_results_staff_all" on public.extraction_results for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "offer_versions_staff_read" on public.offer_versions for select to authenticated using (public.is_staff());
create policy "audit_logs_staff_read" on public.audit_logs for select to authenticated using (public.is_staff());
create policy "audit_logs_staff_insert" on public.audit_logs for insert to authenticated with check (public.is_staff() and actor_id = auth.uid());
create policy "application_settings_staff_read" on public.application_settings for select to authenticated using (public.is_staff() or auth.uid() is not null);
create policy "application_settings_admin_write" on public.application_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ============================================================
-- Grants
-- ============================================================
grant usage on schema public to anon, authenticated, service_role;
grant select on public.districts, public.cities, public.categories, public.banks, public.card_products,
  public.merchants, public.merchant_branches, public.offers, public.offer_cards, public.offer_locations,
  public.offer_categories, public.installment_plans to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant insert on public.offer_reports, public.contact_messages to anon;
grant insert on public.audit_logs to authenticated;
grant all on all tables in schema public to service_role;
grant usage on schema public to service_role;
