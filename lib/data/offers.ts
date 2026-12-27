import { createClient } from '@/lib/supabase/server'
import { todayInColombo } from '@/lib/format'
import { getReferenceData } from './reference'
import { hideDemoData } from './demo'
import type {
  CardKind,
  CardNetwork,
  DiscountType,
  InterestMethod,
  OfferDetail,
  OfferListItem,
  OfferSearchParams,
  OfferSearchResult,
  SortKey,
  VerificationStatus,
} from '@/types'

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max)

const emptyResult = (page: number, perPage: number): OfferSearchResult => ({
  items: [],
  total: 0,
  page,
  perPage,
  pageCount: 0,
})

/**
 * Runs the database-backed search (public.search_offers). Slug-based filters are
 * resolved against reference data; unknown slugs deliberately return no results.
 */
export async function searchOffers(params: OfferSearchParams = {}): Promise<OfferSearchResult> {
  const perPage = clamp(params.perPage ?? 12, 1, 48)
  const page = Math.max(params.page ?? 1, 1)

  const ref = await getReferenceData()
  const bySlug = <T extends { slug: string }>(list: T[], slug?: string) => (slug ? list.find((x) => x.slug === slug) : undefined)

  const bank = bySlug(ref.banks, params.bank)
  const category = bySlug(ref.categories, params.category)
  const district = bySlug(ref.districts, params.district)
  const city = bySlug(ref.cities, params.city)
  const merchant = bySlug(ref.merchants, params.merchant)
  const cardProduct = bySlug(ref.cards, params.cardProduct)

  const slugFilters: Array<[string | undefined, unknown]> = [
    [params.bank, bank],
    [params.category, category],
    [params.district, district],
    [params.city, city],
    [params.merchant, merchant],
    [params.cardProduct, cardProduct],
  ]
  if (slugFilters.some(([slug, found]) => Boolean(slug) && !found)) return emptyResult(page, perPage)

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('search_offers', {
    p_exclude_demo: await hideDemoData(),
    p_q: params.q?.trim() || null,
    p_bank: bank?.id ?? null,
    p_card_product: cardProduct?.id ?? null,
    p_card_kind: (params.cardKind as CardKind | undefined) ?? null,
    p_network: (params.network as CardNetwork | undefined) ?? null,
    p_category: category?.id ?? null,
    p_district: district?.id ?? null,
    p_city: city?.id ?? null,
    p_merchant: merchant?.id ?? null,
    p_min_discount: params.minDiscount ?? null,
    p_max_min_purchase: params.maxMinPurchase ?? null,
    p_valid_on: params.validOn ?? null,
    p_weekend: params.weekend ?? false,
    p_online_only: params.onlineOnly ?? false,
    p_in_store: params.inStore ?? false,
    p_cashback: params.cashback ?? false,
    p_installments: params.installments ?? false,
    p_verified: params.verified ?? false,
    p_expiring_days: params.expiringDays ?? null,
    p_my_cards: params.myCards && params.myCards.length > 0 ? params.myCards : null,
    p_include_upcoming: params.includeUpcoming ?? false,
    p_only_upcoming: params.onlyUpcoming ?? false,
    p_sort: (params.sort as SortKey | undefined) ?? 'recommended',
    p_limit: perPage,
    p_offset: (page - 1) * perPage,
  })

  if (error) {
    console.error('[v0] search_offers failed:', error.message)
    return emptyResult(page, perPage)
  }

  const items = (data ?? []) as OfferListItem[]
  const total = items.length > 0 ? Number(items[0].total_count) : 0
  return { items, total, page, perPage, pageCount: Math.ceil(total / perPage) }
}

const OFFER_DETAIL_SELECT = `
  id, slug, title, description, discount_type, discount_percent, fixed_amount, cashback_amount, max_discount, min_purchase,
  start_date, end_date, valid_weekdays, valid_from, valid_to, online_only, promo_code, terms, redemption_instructions,
  source_url, status, verification_status, verified_at, last_checked_at, is_demo, is_featured, view_count, save_count,
  created_at, updated_at,
  merchant:merchants(id, slug, name, description, website, image_url, is_demo, category:categories(id, slug, name, icon)),
  bank:banks(id, slug, name, short_name, accent_color, website),
  offer_cards(card_product:card_products(id, slug, name, kind, network, tier)),
  offer_locations(branch_id, city_id, district_id, is_excluded,
    branch:merchant_branches(id, name, address, latitude, longitude,
      city:cities(id, name, slug, latitude, longitude),
      district:districts(id, name, slug)),
    city:cities(id, name, slug),
    district:districts(id, name, slug)),
  offer_categories(category:categories(id, slug, name, icon)),
  installment_plans(id, title, min_amount, interest_method, annual_rate, months, processing_fee, fee_note, amount_basis, terms, is_active,
    bank:banks(id, slug, name, short_name, accent_color))
`

type Raw = Record<string, any>

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

function mapOfferDetail(row: Raw): OfferDetail {
  const merchant = row.merchant ?? {}
  const plans = Array.isArray(row.installment_plans) ? row.installment_plans : []
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    discount_type: row.discount_type as DiscountType,
    discount_percent: numOrNull(row.discount_percent),
    fixed_amount: numOrNull(row.fixed_amount),
    cashback_amount: numOrNull(row.cashback_amount),
    max_discount: numOrNull(row.max_discount),
    min_purchase: numOrNull(row.min_purchase) ?? 0,
    start_date: row.start_date,
    end_date: row.end_date,
    valid_weekdays: (row.valid_weekdays ?? []).map(Number),
    valid_from: row.valid_from,
    valid_to: row.valid_to,
    online_only: Boolean(row.online_only),
    promo_code: row.promo_code,
    terms: row.terms,
    redemption_instructions: row.redemption_instructions,
    source_url: row.source_url,
    status: row.status,
    verification_status: row.verification_status as VerificationStatus,
    verified_at: row.verified_at,
    last_checked_at: row.last_checked_at,
    is_demo: Boolean(row.is_demo),
    is_featured: Boolean(row.is_featured),
    view_count: Number(row.view_count ?? 0),
    save_count: Number(row.save_count ?? 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
    merchant: {
      id: merchant.id,
      slug: merchant.slug,
      name: merchant.name,
      description: merchant.description ?? null,
      website: merchant.website ?? null,
      image_url: merchant.image_url ?? null,
      is_demo: Boolean(merchant.is_demo),
      category: merchant.category
        ? { id: merchant.category.id, slug: merchant.category.slug, name: merchant.category.name, icon: merchant.category.icon ?? null }
        : null,
    },
    bank: row.bank
      ? {
          id: row.bank.id,
          slug: row.bank.slug,
          name: row.bank.name,
          short_name: row.bank.short_name,
          accent_color: row.bank.accent_color ?? null,
          website: row.bank.website ?? null,
        }
      : null,
    eligible_cards: (Array.isArray(row.offer_cards) ? row.offer_cards : [])
      .map((oc: Raw) => oc.card_product)
      .filter(Boolean)
      .map((c: Raw) => ({ id: c.id, slug: c.slug, name: c.name, kind: c.kind as CardKind, network: c.network as CardNetwork, tier: c.tier ?? null })),
    locations: (Array.isArray(row.offer_locations) ? row.offer_locations : []).map((loc: Raw) => ({
      branch_id: loc.branch_id ?? null,
      city_id: loc.city_id ?? null,
      district_id: loc.district_id ?? null,
      is_excluded: Boolean(loc.is_excluded),
      branch: loc.branch
        ? {
            id: loc.branch.id,
            name: loc.branch.name,
            address: loc.branch.address ?? null,
            latitude: numOrNull(loc.branch.latitude),
            longitude: numOrNull(loc.branch.longitude),
            city: loc.branch.city
              ? {
                  id: loc.branch.city.id,
                  name: loc.branch.city.name,
                  slug: loc.branch.city.slug,
                  latitude: numOrNull(loc.branch.city.latitude),
                  longitude: numOrNull(loc.branch.city.longitude),
                }
              : null,
            district: loc.branch.district ? { id: loc.branch.district.id, name: loc.branch.district.name, slug: loc.branch.district.slug } : null,
          }
        : null,
      city: loc.city ? { id: loc.city.id, name: loc.city.name, slug: loc.city.slug } : null,
      district: loc.district ? { id: loc.district.id, name: loc.district.name, slug: loc.district.slug } : null,
    })),
    categories: (Array.isArray(row.offer_categories) ? row.offer_categories : [])
      .map((oc: Raw) => oc.category)
      .filter(Boolean)
      .map((c: Raw) => ({ id: c.id, slug: c.slug, name: c.name, icon: c.icon ?? null })),
    installment_plans: plans
      .filter((p: Raw) => p.is_active !== false)
      .map((p: Raw) => ({
        id: p.id,
        title: p.title,
        min_amount: numOrNull(p.min_amount) ?? 0,
        interest_method: p.interest_method as InterestMethod,
        annual_rate: numOrNull(p.annual_rate) ?? 0,
        months: (p.months ?? []).map(Number),
        processing_fee: numOrNull(p.processing_fee),
        fee_note: p.fee_note ?? null,
        amount_basis: p.amount_basis === 'original' ? 'original' : 'charged',
        terms: p.terms ?? null,
        is_active: p.is_active !== false,
        bank: p.bank
          ? {
              id: p.bank.id,
              slug: p.bank.slug,
              name: p.bank.name,
              short_name: p.bank.short_name,
              accent_color: p.bank.accent_color ?? null,
            }
          : null,
      })),
  }
}

export async function getOfferDetail(slug: string): Promise<OfferDetail | null> {
  const supabase = await createClient()
  const hideDemo = await hideDemoData()
  let query = supabase
    .from('offers')
    .select(OFFER_DETAIL_SELECT)
    .eq('slug', slug)
    .eq('status', 'published')
  if (hideDemo) query = query.eq('is_demo', false)
  const { data, error } = await query.maybeSingle()

  if (error) {
    console.error('[v0] getOfferDetail failed:', error.message)
    return null
  }
  if (!data) return null
  return mapOfferDetail(data as Raw)
}

export async function getOffersByIds(ids: string[]): Promise<OfferDetail[]> {
  const unique = [...new Set(ids)].slice(0, 4)
  if (unique.length === 0) return []
  const supabase = await createClient()
  let query = supabase
    .from('offers')
    .select(OFFER_DETAIL_SELECT)
    .in('id', unique)
    .eq('status', 'published')
  if (await hideDemoData()) query = query.eq('is_demo', false)
  const { data, error } = await query
  if (error) {
    console.error('[v0] getOffersByIds failed:', error.message)
    return []
  }
  const mapped = (data ?? []).map((row) => mapOfferDetail(row as Raw))
  return unique.map((id) => mapped.find((o) => o.id === id)).filter((o): o is OfferDetail => Boolean(o))
}

export async function getSavedOfferIds(userId: string): Promise<string[]> {
  const supabase = await createClient()
  const { data } = await supabase.from('favorites').select('offer_id').eq('user_id', userId)
  return (data ?? []).map((r: { offer_id: string }) => r.offer_id)
}

export async function getUserCardProductIds(userId: string): Promise<string[]> {
  const supabase = await createClient()
  const { data } = await supabase.from('user_cards').select('card_product_id').eq('user_id', userId)
  return (data ?? []).map((r: { card_product_id: string }) => r.card_product_id)
}

export async function trackOfferView(offerId: string): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('track_offer_view', { p_offer_id: offerId })
  if (error) console.error('[v0] track_offer_view failed:', error.message)
}

export type ActiveOfferCounts = {
  total: number
  byBank: Record<string, number>
  byMerchant: Record<string, number>
  byCategory: Record<string, number>
}

/** Counts of live offers used by directory pages (banks, merchants, categories). */
export async function getActiveOfferCounts(): Promise<ActiveOfferCounts> {
  const supabase = await createClient()
  const today = todayInColombo()
  const hideDemo = await hideDemoData()
  let query = supabase
    .from('offers')
    .select('id, bank_id, merchant_id, is_demo, offer_categories(category_id)')
    .eq('status', 'published')
    .gte('end_date', today)
  if (hideDemo) query = query.eq('is_demo', false)
  const { data, error } = await query

  if (error) {
    console.error('[v0] getActiveOfferCounts failed:', error.message)
    return { total: 0, byBank: {}, byMerchant: {}, byCategory: {} }
  }

  const counts: ActiveOfferCounts = { total: 0, byBank: {}, byMerchant: {}, byCategory: {} }
  for (const row of (data ?? []) as Raw[]) {
    counts.total += 1
    if (row.bank_id) counts.byBank[row.bank_id] = (counts.byBank[row.bank_id] ?? 0) + 1
    if (row.merchant_id) counts.byMerchant[row.merchant_id] = (counts.byMerchant[row.merchant_id] ?? 0) + 1
    for (const oc of row.offer_categories ?? []) {
      if (oc.category_id) counts.byCategory[oc.category_id] = (counts.byCategory[oc.category_id] ?? 0) + 1
    }
  }
  return counts
}
