export type DiscountType = 'percentage' | 'fixed' | 'cashback' | 'installment'
export type OfferStatus = 'draft' | 'pending_review' | 'published' | 'rejected' | 'expired' | 'archived'
export type VerificationStatus = 'unverified' | 'verified'
export type CardKind = 'credit' | 'debit' | 'prepaid'
export type CardNetwork = 'visa' | 'mastercard' | 'amex' | 'other'
export type InterestMethod = 'zero' | 'flat' | 'reducing'
export type SortKey = 'recommended' | 'savings' | 'discount' | 'newest' | 'expiring' | 'popular' | 'nearest'

export const DISCOUNT_TYPES: DiscountType[] = ['percentage', 'fixed', 'cashback', 'installment']
export const CARD_KINDS: CardKind[] = ['credit', 'debit', 'prepaid']
export const CARD_NETWORKS: CardNetwork[] = ['visa', 'mastercard', 'amex', 'other']
export const OFFER_STATUSES: OfferStatus[] = ['draft', 'pending_review', 'published', 'rejected', 'expired', 'archived']
export const SORT_KEYS: SortKey[] = ['recommended', 'savings', 'discount', 'newest', 'expiring', 'popular']

export type Bank = {
  id: string
  slug: string
  name: string
  short_name: string
  accent_color: string | null
  website: string | null
  is_active: boolean
}

export type CardProduct = {
  id: string
  bank_id: string
  slug: string
  name: string
  kind: CardKind
  network: CardNetwork
  tier: string | null
  is_active: boolean
}

export type Category = {
  id: string
  slug: string
  name: string
  name_si: string | null
  name_ta: string | null
  icon: string | null
  sort_order: number
}

export type District = { id: string; slug: string; name: string }

export type City = {
  id: string
  district_id: string
  slug: string
  name: string
  latitude: number | null
  longitude: number | null
}

export type Merchant = {
  id: string
  slug: string
  name: string
  description: string | null
  category_id: string | null
  website: string | null
  image_url: string | null
  is_demo: boolean
}

export type OfferSearchParams = {
  q?: string
  bank?: string
  cardProduct?: string
  cardKind?: CardKind
  network?: CardNetwork
  category?: string
  district?: string
  city?: string
  merchant?: string
  minDiscount?: number
  maxMinPurchase?: number
  validOn?: string
  weekend?: boolean
  onlineOnly?: boolean
  inStore?: boolean
  cashback?: boolean
  installments?: boolean
  verified?: boolean
  expiringDays?: number
  myCards?: string[]
  includeUpcoming?: boolean
  onlyUpcoming?: boolean
  sort?: SortKey
  page?: number
  perPage?: number
}

/** Row shape returned by the search_offers SQL function. */
export type OfferListItem = {
  id: string
  slug: string
  title: string
  merchant_name: string
  merchant_slug: string
  category_slug: string | null
  category_name: string | null
  category_icon: string | null
  bank_name: string | null
  bank_slug: string | null
  bank_short: string | null
  bank_color: string | null
  discount_type: DiscountType
  discount_percent: number | null
  fixed_amount: number | null
  cashback_amount: number | null
  max_discount: number | null
  min_purchase: number
  start_date: string
  end_date: string
  online_only: boolean
  promo_code: string | null
  verification_status: VerificationStatus
  last_checked_at: string | null
  is_demo: boolean
  is_featured: boolean
  save_count: number
  view_count: number
  card_kinds: string | null
  city_names: string | null
  district_names: string | null
  has_installments: boolean
  total_count: number
}

export type OfferSearchResult = {
  items: OfferListItem[]
  total: number
  page: number
  perPage: number
  pageCount: number
}

export type InstallmentPlan = {
  id: string
  title: string
  min_amount: number
  interest_method: InterestMethod
  annual_rate: number
  months: number[]
  processing_fee: number | null
  fee_note: string | null
  amount_basis: 'original' | 'charged'
  terms: string | null
  is_active: boolean
  bank: Pick<Bank, 'id' | 'slug' | 'name' | 'short_name' | 'accent_color'> | null
}

export type OfferLocation = {
  branch_id: string | null
  city_id: string | null
  district_id: string | null
  is_excluded: boolean
  branch: {
    id: string
    name: string
    address: string | null
    latitude: number | null
    longitude: number | null
    city: { id: string; name: string; slug: string; latitude: number | null; longitude: number | null } | null
    district: { id: string; name: string; slug: string } | null
  } | null
  city: { id: string; name: string; slug: string } | null
  district: { id: string; name: string; slug: string } | null
}

export type OfferDetail = {
  id: string
  slug: string
  title: string
  description: string | null
  discount_type: DiscountType
  discount_percent: number | null
  fixed_amount: number | null
  cashback_amount: number | null
  max_discount: number | null
  min_purchase: number
  start_date: string
  end_date: string
  valid_weekdays: number[]
  valid_from: string | null
  valid_to: string | null
  online_only: boolean
  promo_code: string | null
  terms: string | null
  redemption_instructions: string | null
  source_url: string | null
  status: OfferStatus
  verification_status: VerificationStatus
  verified_at: string | null
  last_checked_at: string | null
  is_demo: boolean
  is_featured: boolean
  view_count: number
  save_count: number
  created_at: string
  updated_at: string
  merchant: {
    id: string
    slug: string
    name: string
    description: string | null
    website: string | null
    image_url: string | null
    is_demo: boolean
    category: { id: string; slug: string; name: string; icon: string | null } | null
  }
  bank: { id: string; slug: string; name: string; short_name: string; accent_color: string | null; website: string | null } | null
  eligible_cards: {
    id: string
    slug: string
    name: string
    kind: CardKind
    network: CardNetwork
    tier: string | null
  }[]
  locations: OfferLocation[]
  categories: { id: string; slug: string; name: string; icon: string | null }[]
  installment_plans: InstallmentPlan[]
}

export type SavedOfferRow = {
  created_at: string
  offer: {
    id: string
    slug: string
    title: string
    end_date: string
    discount_type: DiscountType
    discount_percent: number | null
    fixed_amount: number | null
    cashback_amount: number | null
    max_discount: number | null
    min_purchase: number
    merchant: { name: string; slug: string } | null
    bank: { name: string; short_name: string; accent_color: string | null } | null
  } | null
}

export type NotificationRow = {
  id: string
  type: string
  title: string
  body: string | null
  link: string | null
  read_at: string | null
  created_at: string
}

export type UserCardRow = {
  id: string
  is_preferred: boolean
  created_at: string
  card_product: {
    id: string
    name: string
    kind: CardKind
    network: CardNetwork
    tier: string | null
    bank: { id: string; name: string; short_name: string; slug: string; accent_color: string | null } | null
  } | null
}

export type ReportRow = {
  id: string
  offer_id: string
  reason: string
  details: string | null
  status: 'open' | 'resolved' | 'dismissed'
  created_at: string
  offer: { slug: string; title: string } | null
}

export type SourceRow = {
  id: string
  name: string
  institution: string | null
  url: string
  allowed_domain: string
  source_type: string
  permission_status: 'pending' | 'approved' | 'revoked'
  collection_method: string | null
  adapter_key?: string | null
  schedule: string
  is_active: boolean
  last_success_at: string | null
  last_attempted_at: string | null
  status: 'idle' | 'healthy' | 'degraded' | 'failing'
  error_message: string | null
  is_demo: boolean
}

export type CollectionJobRow = {
  id: string
  source_id: string | null
  status: 'queued' | 'running' | 'succeeded' | 'failed' | 'skipped'
  started_at: string | null
  finished_at: string | null
  stats: Record<string, unknown>
  error_message: string | null
  created_at: string
  source: { name: string } | null
}
