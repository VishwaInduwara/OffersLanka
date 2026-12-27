import { offerTiming } from '@/lib/offers'
import type { OfferListItem } from '@/types'

export type RecommendationContext = {
  /** Slugs of categories the user is interested in. */
  categorySlugs: string[]
  /** City name the user chose (e.g. "Colombo"), if any. */
  cityName: string | null
  /** District name the user chose, if any. */
  districtName: string | null
  /** Monthly card budget in LKR, if provided. */
  budget: number | null
  /** Discount types the user prefers, e.g. ['cashback']. */
  discountTypes: string[]
  /** Draft subtotal a user might spend, used to estimate percentage savings. */
  typicalSpend?: number
  /** Bank short names the user holds cards from (e.g. ['Sampath', 'HNB']). */
  cardBanks?: string[]
}

export type ScoredOffer = {
  offer: OfferListItem
  score: number
  reasons: string[]
  breakdown: { savings: number; location: number; category: number; urgency: number; preference: number }
}

/** Default weights, mirrored in application_settings.recommendation_weights. */
export const DEFAULT_WEIGHTS = { savings: 40, location: 25, category: 20, urgency: 10, preferences: 5 }

const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1)

/** Rough maximum saving a cardholder could realise on this offer. */
export function potentialSavings(offer: Pick<OfferListItem, 'discount_type' | 'discount_percent' | 'fixed_amount' | 'cashback_amount' | 'max_discount'>, typicalSpend = 20000): number {
  const pctValue = offer.discount_percent ? (offer.discount_percent / 100) * typicalSpend : 0
  const capped = offer.max_discount ? Math.min(pctValue, offer.max_discount) : pctValue
  switch (offer.discount_type) {
    case 'percentage':
      return Math.max(capped, 0)
    case 'fixed':
      return offer.fixed_amount ?? 0
    case 'cashback': {
      const pctCash = offer.discount_percent ? (offer.discount_percent / 100) * typicalSpend : 0
      const c = offer.cashback_amount ?? offer.fixed_amount ?? pctCash
      return offer.max_discount ? Math.min(c, offer.max_discount) : c
    }
    case 'installment':
      return offer.discount_percent ? (offer.discount_percent / 100) * typicalSpend : 0
    default:
      return 0
  }
}

/**
 * Scores an already-eligible offer for a user (eligibility is filtered by the
 * search query using the user's card product IDs before scoring).
 */
export function scoreOffer(offer: OfferListItem, ctx: RecommendationContext, now: Date = new Date()): ScoredOffer {
  const typicalSpend = ctx.typicalSpend ?? 20000
  const reasons: string[] = []

  // 1. Savings potential (0-40)
  const savingsRaw = potentialSavings(offer, typicalSpend)
  const savings = clamp01(savingsRaw / 10000) * DEFAULT_WEIGHTS.savings
  if (savingsRaw >= 2500) reasons.push(`Could save up to Rs. ${Math.round(savingsRaw).toLocaleString('en-LK')}`)

  // 2. Location fit (0-25)
  let location = DEFAULT_WEIGHTS.location * 0.6
  const cities = (offer.city_names ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  const districts = (offer.district_names ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  if (cities.length === 0 && districts.length === 0) {
    location = DEFAULT_WEIGHTS.location * 0.7 // nationwide / online
    if (offer.online_only) reasons.push('Available online island-wide')
  } else if (ctx.cityName && cities.some((c) => c.toLowerCase() === ctx.cityName!.toLowerCase())) {
    location = DEFAULT_WEIGHTS.location
    reasons.push(`Available in ${ctx.cityName}`)
  } else if (ctx.districtName && (districts.includes(ctx.districtName) || districts.length === 0)) {
    location = DEFAULT_WEIGHTS.location * 0.8
    reasons.push(`Available in ${ctx.districtName} District`)
  } else {
    location = DEFAULT_WEIGHTS.location * 0.2
  }

  // 3. Category interest (0-20)
  const categoryMatch = offer.category_slug ? ctx.categorySlugs.includes(offer.category_slug) : false
  const category = categoryMatch ? DEFAULT_WEIGHTS.category : DEFAULT_WEIGHTS.category * 0.35
  if (categoryMatch && offer.category_name) reasons.push(`Matches your interest in ${offer.category_name}`)

  // 4. Urgency / timing (0-10)
  const timing = offerTiming(offer.start_date, offer.end_date, now)
  let urgency = DEFAULT_WEIGHTS.urgency * 0.2
  if (timing.state === 'upcoming') urgency = DEFAULT_WEIGHTS.urgency * 0.4
  else if (timing.daysLeft <= 3) {
    urgency = DEFAULT_WEIGHTS.urgency
    reasons.push(timing.daysLeft === 0 ? 'Ends today' : `Ends in ${timing.daysLeft} day${timing.daysLeft === 1 ? '' : 's'}`)
  } else if (timing.daysLeft <= 7) {
    urgency = DEFAULT_WEIGHTS.urgency * 0.75
    reasons.push(`Ends in ${timing.daysLeft} days`)
  } else if (timing.daysLeft <= 14) urgency = DEFAULT_WEIGHTS.urgency * 0.5

  // 5. Preference fit (0-5)
  let preference = 0
  if (ctx.discountTypes.includes(offer.discount_type)) {
    preference += 3
    reasons.push(`You prefer ${offer.discount_type} offers`)
  }
  if (ctx.budget !== null && offer.min_purchase <= ctx.budget) {
    preference += 2
  } else if (ctx.budget !== null && offer.min_purchase > ctx.budget) {
    preference -= 2
  }
  if (offer.bank_short && ctx.cardBanks?.includes(offer.bank_short)) {
    reasons.push(`Works with your ${offer.bank_short} card`)
  }

  const breakdown = {
    savings: Math.round(savings * 10) / 10,
    location: Math.round(location * 10) / 10,
    category: Math.round(category * 10) / 10,
    urgency: Math.round(urgency * 10) / 10,
    preference: Math.round(preference * 10) / 10,
  }
  const score = Math.round((savings + location + category + urgency + preference) * 10) / 10
  return { offer, score, reasons: [...new Set(reasons)].slice(0, 3), breakdown }
}

export function rankOffers(offers: OfferListItem[], ctx: RecommendationContext, now: Date = new Date()): ScoredOffer[] {
  return offers
    .map((offer) => scoreOffer(offer, ctx, now))
    .sort((a, b) => b.score - a.score || a.offer.end_date.localeCompare(b.offer.end_date))
}
