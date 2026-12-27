import { todayInColombo } from '@/lib/format'
import {
  CARD_KINDS,
  CARD_NETWORKS,
  DISCOUNT_TYPES,
  SORT_KEYS,
  type CardKind,
  type CardNetwork,
  type DiscountType,
  type OfferSearchParams,
  type SortKey,
} from '@/types'

export type ExploreQuery = {
  q?: string
  bank?: string
  category?: string
  district?: string
  city?: string
  cardProduct?: string
  cardKind?: CardKind
  network?: CardNetwork
  discountType?: DiscountType
  min?: number
  budget?: number
  valid?: 'today' | 'tomorrow' | 'weekend'
  online?: boolean
  inStore?: boolean
  verified?: boolean
  installments?: boolean
  cashback?: boolean
  expiring?: number
  mycards?: boolean
  upcoming?: boolean
  sort?: SortKey
  page?: number
}

export type RawSearchParams = Record<string, string | string[] | undefined>

const first = (v: string | string[] | undefined): string | undefined => {
  const value = Array.isArray(v) ? v[0] : v
  return value?.trim() ? value.trim() : undefined
}

const bool = (v: string | string[] | undefined): boolean => {
  const s = first(v)
  return s === '1' || s === 'true'
}

const clampNum = (v: string | undefined, min: number, max: number): number | undefined => {
  if (!v) return undefined
  const n = Number(v)
  if (!Number.isFinite(n)) return undefined
  return Math.min(Math.max(Math.round(n), min), max)
}

export function parseExploreParams(sp: RawSearchParams): ExploreQuery {
  const cardKindRaw = first(sp.card)
  const networkRaw = first(sp.network)
  const typeRaw = first(sp.type)
  const validRaw = first(sp.valid)
  const sortRaw = first(sp.sort)

  return {
    q: first(sp.q)?.slice(0, 120),
    bank: first(sp.bank),
    category: first(sp.category),
    district: first(sp.district),
    city: first(sp.city),
    cardProduct: first(sp.cardProduct),
    cardKind: CARD_KINDS.includes(cardKindRaw as CardKind) ? (cardKindRaw as CardKind) : undefined,
    network: CARD_NETWORKS.includes(networkRaw as CardNetwork) ? (networkRaw as CardNetwork) : undefined,
    discountType: DISCOUNT_TYPES.includes(typeRaw as DiscountType) ? (typeRaw as DiscountType) : undefined,
    min: clampNum(first(sp.min), 0, 100),
    budget: clampNum(first(sp.budget), 0, 10_000_000),
    valid: validRaw === 'today' || validRaw === 'tomorrow' || validRaw === 'weekend' ? validRaw : undefined,
    online: bool(sp.online),
    inStore: bool(sp.inStore),
    verified: bool(sp.verified),
    installments: bool(sp.installments),
    cashback: bool(sp.cashback),
    expiring: clampNum(first(sp.expiring), 1, 60),
    mycards: bool(sp.mycards),
    upcoming: bool(sp.upcoming),
    sort: SORT_KEYS.includes(sortRaw as SortKey) ? (sortRaw as SortKey) : undefined,
    page: clampNum(first(sp.page), 1, 500),
  }
}

export function exploreQueryToSearchParams(query: ExploreQuery): URLSearchParams {
  const params = new URLSearchParams()
  const set = (key: string, value: string | number | undefined | null) => {
    if (value === undefined || value === null || value === '') return
    params.set(key, String(value))
  }
  const setBool = (key: string, value?: boolean) => {
    if (value) params.set(key, '1')
  }
  set('q', query.q)
  set('bank', query.bank)
  set('category', query.category)
  set('district', query.district)
  set('city', query.city)
  set('cardProduct', query.cardProduct)
  set('card', query.cardKind)
  set('network', query.network)
  set('type', query.discountType)
  set('min', query.min)
  set('budget', query.budget)
  set('valid', query.valid)
  set('expiring', query.expiring)
  set('sort', query.sort)
  if (query.page && query.page > 1) params.set('page', String(query.page))
  setBool('online', query.online)
  setBool('inStore', query.inStore)
  setBool('verified', query.verified)
  setBool('installments', query.installments)
  setBool('cashback', query.cashback)
  setBool('mycards', query.mycards)
  setBool('upcoming', query.upcoming)
  return params
}

export function buildExploreHref(query: ExploreQuery): string {
  const qs = exploreQueryToSearchParams(query).toString()
  return qs ? `/explore?${qs}` : '/explore'
}

export function addDaysToColombo(days: number): string {
  const today = todayInColombo()
  const d = new Date(`${today}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function exploreQueryToSearchParamsForRpc(query: ExploreQuery, myCards: string[] = []): OfferSearchParams {
  const rpc: OfferSearchParams = {
    q: query.q,
    bank: query.bank,
    category: query.category,
    district: query.district,
    city: query.city,
    cardProduct: query.cardProduct,
    cardKind: query.cardKind,
    network: query.network,
    minDiscount: query.min,
    maxMinPurchase: query.budget,
    onlineOnly: query.online,
    inStore: query.inStore,
    verified: query.verified,
    installments: query.installments,
    cashback: query.cashback,
    expiringDays: query.expiring,
    includeUpcoming: query.upcoming,
    myCards: query.mycards ? myCards : undefined,
    sort: query.sort ?? 'recommended',
    page: query.page ?? 1,
    perPage: 12,
  }

  if (query.discountType === 'cashback') rpc.cashback = true
  if (query.discountType === 'installment') rpc.installments = true
  if (query.valid === 'today') rpc.validOn = todayInColombo()
  if (query.valid === 'tomorrow') rpc.validOn = addDaysToColombo(1)
  if (query.valid === 'weekend') rpc.weekend = true

  return rpc
}

export function countActiveFilters(query: ExploreQuery): number {
  const keys: (keyof ExploreQuery)[] = [
    'q',
    'bank',
    'category',
    'district',
    'city',
    'cardProduct',
    'cardKind',
    'network',
    'discountType',
    'min',
    'budget',
    'valid',
    'online',
    'inStore',
    'verified',
    'installments',
    'cashback',
    'expiring',
    'mycards',
    'upcoming',
  ]
  return keys.reduce((count, key) => {
    const v = query[key]
    return count + (v === undefined || v === false ? 0 : 1)
  }, 0)
}
