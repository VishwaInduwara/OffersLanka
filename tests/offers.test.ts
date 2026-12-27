import { describe, expect, it } from 'vitest'
import {
  cardRequirementText,
  checkEligibility,
  describeDiscount,
  discountHeadline,
  locationSummary,
  offerTiming,
  timingLabel,
} from '@/lib/offers'
import type { OfferDetail } from '@/types'

const base = { discount_percent: null, fixed_amount: null, cashback_amount: null, max_discount: null, min_purchase: 0 }

describe('discount helpers', () => {
  it('describes a capped percentage offer', () => {
    const offer = { ...base, discount_type: 'percentage' as const, discount_percent: 25, max_discount: 5000, min_purchase: 6000 }
    expect(discountHeadline(offer).value).toBe('25%')
    expect(discountHeadline(offer).tone).toBe('primary')
    expect(describeDiscount(offer)).toContain('up to Rs. 5,000')
    expect(describeDiscount(offer)).toContain('on spends over Rs. 6,000')
  })

  it('describes cashback offers with savings tone', () => {
    const offer = { ...base, discount_type: 'cashback' as const, cashback_amount: 2500, min_purchase: 40000 }
    expect(discountHeadline(offer)).toMatchObject({ value: 'Rs. 2,500', tone: 'savings' })
  })

  it('describes zero-interest installment offers', () => {
    const offer = { discount_type: 'installment' as const, ...base }
    expect(discountHeadline(offer)).toMatchObject({ value: '0%', label: 'Interest' })
    expect(describeDiscount(offer)).toBe('0% interest installment plan')
  })
})

describe('offerTiming', () => {
  const now = new Date('2026-12-27T06:00:00Z') // 11:30 in Colombo

  it('marks active offers and counts days left', () => {
    const timing = offerTiming('2026-12-20', '2026-12-30', now)
    expect(timing.state).toBe('active')
    expect(timing.daysLeft).toBe(3)
    expect(timing.endsSoon).toBe(true)
    expect(timingLabel(timing)).toBe('Ends in 3 d')
  })

  it('marks future offers as upcoming', () => {
    const timing = offerTiming('2027-01-05', '2027-01-20', now)
    expect(timing.state).toBe('upcoming')
    expect(timingLabel(timing)).toBe('Starts in 9 d')
  })

  it('marks past offers as expired', () => {
    const timing = offerTiming('2026-12-01', '2026-12-20', now)
    expect(timing.state).toBe('expired')
    expect(timingLabel(timing)).toBe('Expired')
  })
})

describe('card requirements and eligibility', () => {
  it('summarises bank and card kind requirements', () => {
    expect(cardRequirementText({ bank_short: 'HNB', card_kinds: 'credit', bank_name: 'Hatton National Bank' })).toBe('Credit cards from HNB')
    expect(cardRequirementText({ bank_short: 'BOC', card_kinds: null, bank_name: 'Bank of Ceylon' })).toBe('Any BOC card')
    expect(cardRequirementText({ bank_short: null, card_kinds: null, bank_name: null })).toBe('Any payment method')
  })

  it('returns generic eligibility for merchant-wide offers', () => {
    const result = checkEligibility({ bank: null, eligible_cards: [] }, [], false)
    expect(result.status).toBe('generic')
  })

  it('asks guests to sign in when card criteria exist', () => {
    const offer = {
      bank: { id: 'b', slug: 's', name: 'Sampath Bank', short_name: 'Sampath', accent_color: null, website: null },
      eligible_cards: [{ id: 'c1', slug: 'c1', name: 'Visa Platinum', kind: 'credit' as const, network: 'visa' as const, tier: 'Platinum' }],
    }
    expect(checkEligibility(offer, [], false).status).toBe('login')
    expect(checkEligibility(offer, ['c2'], true).status).toBe('ineligible')
    expect(checkEligibility(offer, ['c1'], true).status).toBe('eligible')
  })

  it('summarises locations', () => {
    const offer = { online_only: false } as Pick<OfferDetail, 'locations' | 'online_only'>
    expect(locationSummary({ ...offer, locations: [] })).toBe('Nationwide')
    expect(locationSummary({ online_only: true, locations: [] })).toBe('Nationwide online')
  })
})
