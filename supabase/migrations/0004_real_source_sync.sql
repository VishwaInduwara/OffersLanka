-- Real-source sync support: provenance, per-source adapters, and a public
-- search that can exclude fictional demo offers.

alter table public.offers
  add column if not exists source_id uuid references public.source_registry(id) on delete set null;

alter table public.source_registry
  add column if not exists adapter_key text;

create index if not exists offers_source_id_idx on public.offers (source_id);

drop function if exists public.search_offers(
  text, uuid, uuid, public.card_kind, public.card_network, uuid, uuid, uuid, uuid,
  numeric, numeric, date, boolean, boolean, boolean, boolean, boolean, boolean, int,
  uuid[], boolean, boolean, text, int, int
);

create or replace function public.search_offers(
  p_q text default null,
  p_bank uuid default null,
  p_card_product uuid default null,
  p_card_kind public.card_kind default null,
  p_network public.card_network default null,
  p_category uuid default null,
  p_district uuid default null,
  p_city uuid default null,
  p_merchant uuid default null,
  p_min_discount numeric default null,
  p_max_min_purchase numeric default null,
  p_valid_on date default null,
  p_weekend boolean default false,
  p_online_only boolean default false,
  p_in_store boolean default false,
  p_cashback boolean default false,
  p_installments boolean default false,
  p_verified boolean default false,
  p_expiring_days int default null,
  p_my_cards uuid[] default null,
  p_include_upcoming boolean default false,
  p_only_upcoming boolean default false,
  p_exclude_demo boolean default false,
  p_sort text default 'recommended',
  p_limit int default 12,
  p_offset int default 0
)
returns table (
  id uuid,
  slug text,
  title text,
  merchant_name text,
  merchant_slug text,
  category_slug text,
  category_name text,
  category_icon text,
  bank_name text,
  bank_slug text,
  bank_short text,
  bank_color text,
  discount_type public.discount_type,
  discount_percent numeric,
  fixed_amount numeric,
  cashback_amount numeric,
  max_discount numeric,
  min_purchase numeric,
  start_date date,
  end_date date,
  online_only boolean,
  promo_code text,
  verification_status public.verification_status,
  last_checked_at timestamptz,
  is_demo boolean,
  is_featured boolean,
  save_count int,
  view_count int,
  card_kinds text,
  city_names text,
  district_names text,
  has_installments boolean,
  total_count bigint
)
language sql stable security invoker set search_path = '' as $$
  with params as (
    select (now() at time zone 'Asia/Colombo')::date as today,
           replace(replace(coalesce(p_q, ''), '%', '\%'), '_', '\_') as q
  ),
  eligible as (
    select
      o.id, o.slug, o.title, o.created_at,
      m.name as merchant_name, m.slug as merchant_slug,
      c.slug as category_slug, c.name as category_name, c.icon as category_icon,
      b.name as bank_name, b.slug as bank_slug, b.short_name as bank_short, b.accent_color as bank_color,
      o.discount_type, o.discount_percent, o.fixed_amount, o.cashback_amount, o.max_discount,
      o.min_purchase, o.start_date, o.end_date, o.online_only, o.promo_code,
      o.verification_status, o.last_checked_at, o.is_demo, o.is_featured,
      o.save_count, o.view_count,
      (select string_agg(distinct cp.kind::text, ',')
         from public.offer_cards oc join public.card_products cp on cp.id = oc.card_product_id
        where oc.offer_id = o.id) as card_kinds,
      (select string_agg(distinct ci.name, ', ' order by ci.name)
         from public.offer_locations ol join public.cities ci on ci.id = ol.city_id
        where ol.offer_id = o.id and not ol.is_excluded) as city_names,
      (select string_agg(distinct d.name, ', ' order by d.name)
         from public.offer_locations ol join public.districts d on d.id = ol.district_id
        where ol.offer_id = o.id and not ol.is_excluded) as district_names,
      (exists (select 1 from public.installment_plans ip where ip.offer_id = o.id and ip.is_active)
        or o.discount_type = 'installment') as has_installments,
      -- location matching helpers
      (exists (select 1 from public.offer_locations ol where ol.offer_id = o.id and not ol.is_excluded)) as has_included,
      (p_city is not null and exists (
        select 1 from public.offer_locations ol
        left join public.merchant_branches mb on mb.id = ol.branch_id
        where ol.offer_id = o.id and not ol.is_excluded
          and (ol.city_id = p_city or mb.city_id = p_city))) as city_match,
      (p_city is not null and exists (
        select 1 from public.offer_locations ol
        left join public.merchant_branches mb on mb.id = ol.branch_id
        where ol.offer_id = o.id and ol.is_excluded
          and (ol.city_id = p_city or mb.city_id = p_city))) as city_excluded,
      (p_district is not null and exists (
        select 1 from public.offer_locations ol
        left join public.merchant_branches mb on mb.id = ol.branch_id
        left join public.cities ci on ci.id = coalesce(ol.city_id, mb.city_id)
        where ol.offer_id = o.id and not ol.is_excluded
          and (ol.district_id = p_district or ci.district_id = p_district))) as district_match,
      (p_district is not null and exists (
        select 1 from public.offer_locations ol
        left join public.merchant_branches mb on mb.id = ol.branch_id
        left join public.cities ci on ci.id = coalesce(ol.city_id, mb.city_id)
        where ol.offer_id = o.id and ol.is_excluded
          and (ol.district_id = p_district or ci.district_id = p_district))) as district_excluded
    from public.offers o
    join public.merchants m on m.id = o.merchant_id
    left join public.categories c on c.id = m.category_id
    left join public.banks b on b.id = o.bank_id
    cross join params p
    where o.status = 'published'
      and (not p_exclude_demo or not o.is_demo)
      and o.end_date >= p.today
      and (
        case
          when p_only_upcoming then o.start_date > p.today
          when p_include_upcoming then true
          else o.start_date <= p.today
        end
      )
      and (p_valid_on is null or (
        o.start_date <= p_valid_on and o.end_date >= p_valid_on
        and extract(dow from p_valid_on)::smallint = any(o.valid_weekdays)
      ))
      and (not p_weekend or ('{0,6}'::smallint[] <@ o.valid_weekdays))
      and (not p_online_only or o.online_only)
      and (not p_in_store or not o.online_only)
      and (not p_cashback or o.discount_type = 'cashback')
      and (not p_installments or exists (select 1 from public.installment_plans ip where ip.offer_id = o.id and ip.is_active) or o.discount_type = 'installment')
      and (not p_verified or o.verification_status = 'verified')
      and (p_expiring_days is null or o.end_date <= p.today + p_expiring_days)
      and (p_min_discount is null or coalesce(o.discount_percent, 0) >= p_min_discount)
      and (p_max_min_purchase is null or o.min_purchase <= p_max_min_purchase)
      and (p_bank is null or o.bank_id = p_bank or exists (
             select 1 from public.offer_cards oc join public.card_products cp on cp.id = oc.card_product_id
              where oc.offer_id = o.id and cp.bank_id = p_bank))
      and (p_merchant is null or o.merchant_id = p_merchant)
      and (p_category is null or m.category_id = p_category or exists (
             select 1 from public.offer_categories oc where oc.offer_id = o.id and oc.category_id = p_category))
      and (p_card_product is null
             or not exists (select 1 from public.offer_cards oc where oc.offer_id = o.id)
             or exists (select 1 from public.offer_cards oc where oc.offer_id = o.id and oc.card_product_id = p_card_product))
      and (p_card_kind is null
             or not exists (select 1 from public.offer_cards oc where oc.offer_id = o.id)
             or exists (select 1 from public.offer_cards oc join public.card_products cp on cp.id = oc.card_product_id
                         where oc.offer_id = o.id and cp.kind = p_card_kind and (p_network is null or cp.network = p_network)))
      and (p_network is null
             or not exists (select 1 from public.offer_cards oc where oc.offer_id = o.id)
             or exists (select 1 from public.offer_cards oc join public.card_products cp on cp.id = oc.card_product_id
                         where oc.offer_id = o.id and cp.network = p_network))
      and (p_my_cards is null or cardinality(p_my_cards) = 0
             or not exists (select 1 from public.offer_cards oc where oc.offer_id = o.id)
             or exists (select 1 from public.offer_cards oc where oc.offer_id = o.id and oc.card_product_id = any(p_my_cards)))
      and (p_q is null or p_q = '' or
           o.search_vector @@ websearch_to_tsquery('english', p_q)
           or o.title ilike '%' || p.q || '%'
           or coalesce(o.description, '') ilike '%' || p.q || '%'
           or m.name ilike '%' || p.q || '%'
           or coalesce(b.name, '') ilike '%' || p.q || '%'
           or coalesce(b.short_name, '') ilike '%' || p.q || '%'
           or coalesce(c.name, '') ilike '%' || p.q || '%'
           or exists (select 1 from public.offer_categories oc join public.categories cc on cc.id = oc.category_id
                       where oc.offer_id = o.id and cc.name ilike '%' || p.q || '%'))
  ),
  located as (
    select e.* from eligible e
    where (p_city is null or (case when e.has_included then e.city_match else not e.city_excluded end))
      and (p_district is null or (case when e.has_included then e.district_match else not e.district_excluded end))
  )
  select
    l.id, l.slug, l.title, l.merchant_name, l.merchant_slug, l.category_slug, l.category_name, l.category_icon,
    l.bank_name, l.bank_slug, l.bank_short, l.bank_color, l.discount_type, l.discount_percent, l.fixed_amount,
    l.cashback_amount, l.max_discount, l.min_purchase, l.start_date, l.end_date, l.online_only, l.promo_code,
    l.verification_status, l.last_checked_at, l.is_demo, l.is_featured, l.save_count, l.view_count,
    l.card_kinds, l.city_names, l.district_names, l.has_installments,
    count(*) over () as total_count
  from located l
  order by
    case when p_sort = 'discount' then coalesce(l.discount_percent, 0) end desc nulls last,
    case when p_sort = 'savings' then greatest(coalesce(l.max_discount, 0), coalesce(l.fixed_amount, 0), coalesce(l.cashback_amount, 0), coalesce(l.discount_percent, 0) * 100) end desc nulls last,
    case when p_sort = 'newest' then l.created_at end desc nulls last,
    case when p_sort = 'expiring' then l.end_date end asc nulls last,
    case when p_sort = 'popular' then l.save_count + l.view_count end desc nulls last,
    case when p_sort in ('recommended', 'nearest') then (case when l.is_featured then 1 else 0 end) end desc nulls last,
    l.end_date asc,
    l.id
  limit least(greatest(coalesce(p_limit, 12), 1), 60)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

grant execute on function public.search_offers(
  text, uuid, uuid, public.card_kind, public.card_network, uuid, uuid, uuid, uuid,
  numeric, numeric, date, boolean, boolean, boolean, boolean, boolean, boolean, int,
  uuid[], boolean, boolean, boolean, text, int, int
) to anon, authenticated, service_role;


-- Commercial Bank of Ceylon publishes its card promotions on a public page.
-- Registered as an approved public source so the daily 06:00 Asia/Colombo sync can run it.
insert into public.source_registry
  (name, institution, url, allowed_domain, source_type, permission_status, collection_method, schedule, is_active, is_demo, adapter_key, status)
select
  'Commercial Bank — Rewards & Promotions',
  'Commercial Bank of Ceylon',
  'https://www.combank.lk/rewards-promotions',
  'combank.lk',
  'html',
  'approved',
  'public_page',
  'Daily at 06:00 Asia/Colombo (00:30 UTC)',
  true,
  false,
  'combank_rewards',
  'idle'
where not exists (
  select 1 from public.source_registry where url = 'https://www.combank.lk/rewards-promotions'
);
