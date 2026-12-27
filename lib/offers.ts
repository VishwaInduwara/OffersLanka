import { calendarDay, daysBetween, formatCurrency, formatDate, formatPercent, todayInColombo } from '@/lib/format'
import type { DiscountType, OfferDetail, OfferListItem } from '@/types'

export type DiscountShape = {
  discount_type: DiscountType
  discount_percent: number | null
  fixed_amount: number | null
  cashback_amount: number | null
  max_discount?: number | null
  min_purchase?: number | null
}

export type DiscountHeadline = {
  value: string
  label: string
  tone: 'primary' | 'savings'
  detail: string
}

/** Short headline for the ticket stub, e.g. "25% OFF" or "Rs. 2,500 CASHBACK". */
export function discountHeadline(offer: DiscountShape): DiscountHeadline {
  const pct = offer.discount_percent
  const detail = describeDiscount(offer)
  switch (offer.discount_type) {
    case 'percentage':
      return { value: `${formatPercent(pct ?? 0)}`, label: 'OFF', tone: 'primary', detail }
    case 'fixed':
      return { value: formatCurrency(offer.fixed_amount ?? 0), label: 'OFF', tone: 'primary', detail }
    case 'cashback':
      return pct && pct > 0
        ? { value: formatPercent(pct), label: 'Cashback', tone: 'savings', detail }
        : { value: formatCurrency(offer.cashback_amount ?? offer.fixed_amount ?? 0), label: 'Cashback', tone: 'savings', detail }
    case 'installment':
      return pct && pct > 0
        ? { value: formatPercent(pct), label: 'Off + EMI', tone: 'primary', detail }
        : { value: '0%', label: 'Interest', tone: 'savings', detail }
  }
}

/** Full one-line description of the discount mechanics. */
export function describeDiscount(offer: DiscountShape): string {
  const min = offer.min_purchase ?? 0
  const minNote = min > 0 ? ` on spends over ${formatCurrency(min)}` : ''
  switch (offer.discount_type) {
    case 'percentage': {
      const cap = offer.max_discount ? ` up to ${formatCurrency(offer.max_discount)}` : ''
      return `${formatPercent(offer.discount_percent ?? 0)} off${cap}${minNote}`
    }
    case 'fixed':
      return `${formatCurrency(offer.fixed_amount ?? 0)} off${minNote}`
    case 'cashback': {
      if (offer.discount_percent && offer.discount_percent > 0) {
        const cap = offer.max_discount ? ` up to ${formatCurrency(offer.max_discount)}` : ''
        return `${formatPercent(offer.discount_percent)} cashback${cap}${minNote}`
      }
      return `${formatCurrency(offer.cashback_amount ?? offer.fixed_amount ?? 0)} cashback${minNote}`
    }
    case 'installment': {
      if (offer.discount_percent && offer.discount_percent > 0) {
        return `${formatPercent(offer.discount_percent)} off with an installment plan${minNote}`
      }
      return `0% interest installment plan${minNote}`
    }
  }
}

export type OfferTiming = {
  state: 'active' | 'upcoming' | 'expired'
  daysLeft: number
  startsInDays: number
  endsSoon: boolean
}

export function offerTiming(startDate: string, endDate: string, now: Date = new Date()): OfferTiming {
  const today = todayInColombo(now)
  const daysLeft = daysBetween(today, calendarDay(endDate))
  const startsInDays = daysBetween(today, calendarDay(startDate))
  const state: OfferTiming['state'] = daysLeft < 0 ? 'expired' : startsInDays > 0 ? 'upcoming' : 'active'
  return { state, daysLeft, startsInDays, endsSoon: state === 'active' && daysLeft <= 3 }
}

export function timingLabel(timing: OfferTiming): string {
  if (timing.state === 'expired') return 'Expired'
  if (timing.state === 'upcoming') return timing.startsInDays === 1 ? 'Starts tomorrow' : `Starts in ${timing.startsInDays} d`
  if (timing.daysLeft === 0) return 'Ends today'
  if (timing.daysLeft === 1) return 'Ends tomorrow'
  return `Ends in ${timing.daysLeft} d`
}

export function endsLabel(endDate: string): string {
  return `Valid until ${formatDate(endDate)}`
}

/** Card requirement text for list cards (no full card list available). */
export function cardRequirementText(offer: Pick<OfferListItem, 'bank_short' | 'card_kinds' | 'bank_name'>): string {
  if (offer.bank_short) {
    if (offer.card_kinds) {
      const kinds = offer.card_kinds
        .split(',')
        .filter(Boolean)
        .map((k) => `${k.charAt(0).toUpperCase()}${k.slice(1)}`)
        .join(' & ')
      return `${kinds} cards from ${offer.bank_short}`
    }
    return `Any ${offer.bank_short} card`
  }
  return 'Any payment method'
}

const NETWORK_LABELS: Record<string, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'Amex',
  other: 'Card',
}

export function eligibleCardLabels(offer: Pick<OfferDetail, 'eligible_cards'>): string[] {
  return offer.eligible_cards.map((c) => {
    const parts = [c.kind.charAt(0).toUpperCase() + c.kind.slice(1), NETWORK_LABELS[c.network] ?? 'Card']
    if (c.tier) parts.push(c.tier)
    return parts.join(' · ')
  })
}

export function locationSummary(offer: Pick<OfferDetail, 'locations' | 'online_only'>): string {
  const included = offer.locations.filter((l) => !l.is_excluded)
  if (included.length === 0) return offer.online_only ? 'Nationwide online' : 'Nationwide'
  const cities = new Set<string>()
  for (const loc of included) {
    const name = loc.branch?.city?.name ?? loc.city?.name
    if (name) cities.add(name)
    else if (loc.district?.name) cities.add(loc.district.name)
  }
  const names = [...cities]
  if (names.length === 0) return 'Nationwide'
  return names.length <= 3 ? names.join(', ') : `${names.slice(0, 3).join(', ')} +${names.length - 3} more`
}

export type EligibilityResult = {
  status: 'eligible' | 'ineligible' | 'login' | 'generic'
  title: string
  message: string
}

/**
 * Determines whether the offers's card criteria match cards the user owns.
 * `bankId` is the offer's sponsoring bank (null for merchant-wide offers).
 */
export function checkEligibility(
  offer: Pick<OfferDetail, 'bank' | 'eligible_cards'>,
  userCardIds: string[],
  isLoggedIn: boolean,
): EligibilityResult {
  const hasCriteria = offer.eligible_cards.length > 0
  if (!hasCriteria && !offer.bank) {
    return {
      status: 'generic',
      title: 'Any payment method accepted',
      message: 'This merchant offer is not tied to a specific bank card.',
    }
  }
  if (!isLoggedIn) {
    return {
      status: 'login',
      title: 'Sign in to check your eligibility',
      message: 'Add your cards once and we will tell you which offers you already qualify for.',
    }
  }
  if (!hasCriteria) {
    return {
      status: 'generic',
      title: `${offer.bank?.short_name} offers`,
      message: `Not tied to a specific ${offer.bank?.short_name} card — check the terms before you pay.`,
    }
  }
  const match = offer.eligible_cards.some((c) => userCardIds.includes(c.id))
  return match
    ? {
        status: 'eligible',
        title: 'You have an eligible card',
        message: 'One of the cards in your wallet matches this offer. Present it at checkout.',
      }
    : {
        status: 'ineligible',
        title: 'None of your saved cards match',
        message: 'This offer needs a specific card. Add the right card in My cards to see personalised matches.',
      }
}
