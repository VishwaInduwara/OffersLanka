import { describe, expect, it } from 'vitest'
import { potentialSavings, rankOffers, scoreOffer, type RecommendationContext } from '@/lib/recommendations'
import type { OfferListItem } from '@/types'

const now = new Date('2026-12-27T06:00:00Z')

function offer(overrides: Partial<OfferListItem>): OfferListItem {
  return {
    id: overrides.id ?? 'offer-1',
    slug: overrides.slug ?? 'offer-1',
    title: overrides.title ?? 'Test offer',
    merchant_name: 'Test Merchant',
    merchant_slug: 'test-merchant',
    category_slug: 'groceries',
    category_name: 'Groceries',
    category_icon: 'shopping-basket',
    bank_name: 'Sampath Bank',
    bank_slug: 'sampath',
    bank_short: 'Sampath',
    bank_color: '#000000',
    discount_type: 'percentage',
    discount_percent: 10,
    fixed_amount: null,
    cashback_amount: null,
    max_discount: null,
    min_purchase: 0,
    start_date: '2026-12-20',
    end_date: '2027-01-20',
    online_only: false,
    promo_code: null,
    verification_status: 'verified',
    last_checked_at: null,
    is_demo: true,
    is_featured: false,
    save_count: 0,
    view_count: 0,
    card_kinds: 'credit',
    city_names: 'Colombo',
    district_names: 'Colombo',
    has_installments: false,
    total_count: 2,
    ...overrides,
  }
}

const ctx: RecommendationContext = {
  categorySlugs: ['groceries'],
  cityName: 'Colombo',
  districtName: 'Colombo',
  budget: 10000,
  discountTypes: ['percentage'],
  typicalSpend: 20000,
}

describe('potentialSavings', () => {
  it('caps percentage savings at the maximum discount', () => {
    const savings = potentialSavings({ discount_type: 'percentage', discount_percent: 50, fixed_amount: null, cashback_amount: null, max_discount: 2000 }, 20000)
    expect(savings).toBe(2000)
  })

  it('uses the fixed amount for flat offers', () => {
    expect(potentialSavings({ discount_type: 'fixed', discount_percent: null, fixed_amount: 750, cashback_amount: null, max_discount: null }, 20000)).toBe(750)
  })
})

describe('scoreOffer', () => {
  it('rewards offers in the user city and preferred category', () => {
    const local = scoreOffer(offer({ id: 'local' }), ctx, now)
    const remote = scoreOffer(offer({ id: 'remote', city_names: 'Jaffna', district_names: 'Jaffna', category_slug: 'electronics', category_name: 'Electronics' }), ctx, now)
    expect(local.score).toBeGreaterThan(remote.score)
    expect(local.reasons.join(' ')).toContain('Colombo')
    expect(local.reasons.join(' ')).toContain('Groceries')
  })

  it('adds urgency for offers ending within three days', () => {
    const urgent = scoreOffer(offer({ id: 'urgent', end_date: '2026-12-29' }), ctx, now)
    const calm = scoreOffer(offer({ id: 'calm', end_date: '2027-02-28' }), ctx, now)
    expect(urgent.breakdown.urgency).toBeGreaterThan(calm.breakdown.urgency)
    expect(urgent.reasons.join(' ')).toMatch(/Ends in 2 days/)
  })

  it('penalises offers above the user budget', () => {
    const within = scoreOffer(offer({ min_purchase: 5000 }), ctx, now)
    const above = scoreOffer(offer({ min_purchase: 50000 }), ctx, now)
    expect(within.breakdown.preference).toBeGreaterThan(above.breakdown.preference)
  })

  it('ranks by score and then expiry date', () => {
    const ranked = rankOffers(
      [offer({ id: 'b', end_date: '2027-02-01' }), offer({ id: 'a', end_date: '2026-12-28' }), offer({ id: 'c', discount_percent: 30 })],
      ctx,
      now,
    )
    expect(ranked[0].offer.id).toBe('c')
    expect(ranked.map((r) => r.offer.id)).toContain('a')
  })
})
