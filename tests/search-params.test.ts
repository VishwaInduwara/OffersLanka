import { describe, expect, it } from 'vitest'
import {
  buildExploreHref,
  countActiveFilters,
  exploreQueryToSearchParams,
  exploreQueryToSearchParamsForRpc,
  parseExploreParams,
} from '@/lib/search-params'

describe('parseExploreParams', () => {
  it('parses valid filters and ignores invalid enum values', () => {
    const parsed = parseExploreParams({
      q: '  groceries ',
      bank: 'sampath',
      category: 'groceries',
      card: 'credit',
      network: 'visa',
      type: 'cashback',
      min: '20',
      budget: '15000',
      valid: 'weekend',
      verified: '1',
      expiring: '7',
      sort: 'discount',
      page: '2',
      bogus: 'x',
    })
    expect(parsed).toMatchObject({
      q: 'groceries',
      bank: 'sampath',
      category: 'groceries',
      cardKind: 'credit',
      network: 'visa',
      discountType: 'cashback',
      min: 20,
      budget: 15000,
      valid: 'weekend',
      verified: true,
      expiring: 7,
      sort: 'discount',
      page: 2,
    })
    expect(parseExploreParams({ card: 'crypto', sort: 'weird', valid: 'whenever' })).toMatchObject({
      cardKind: undefined,
      sort: undefined,
      valid: undefined,
    })
  })

  it('clamps numeric filters to safe ranges', () => {
    const parsed = parseExploreParams({ min: '900', budget: '-5', page: '0', expiring: '1000' })
    expect(parsed.min).toBe(100)
    expect(parsed.budget).toBe(0)
    expect(parsed.page).toBe(1)
    expect(parsed.expiring).toBe(60)
  })
})

describe('query serialisation', () => {
  it('round-trips through URLSearchParams', () => {
    const query = parseExploreParams({ q: 'tea', bank: 'boc', verified: '1', sort: 'savings', page: '3' })
    const params = exploreQueryToSearchParams(query)
    expect(params.get('q')).toBe('tea')
    expect(params.get('bank')).toBe('boc')
    expect(params.get('verified')).toBe('1')
    expect(params.get('page')).toBe('3')
    const parsedAgain = parseExploreParams(Object.fromEntries(params.entries()))
    expect(parsedAgain.q).toBe('tea')
    expect(parsedAgain.verified).toBe(true)
    expect(parsedAgain.page).toBe(3)
  })

  it('builds clean hrefs without filters', () => {
    expect(buildExploreHref({})).toBe('/explore')
    expect(buildExploreHref({ q: 'dining', sort: 'popular' })).toContain('/explore?q=dining&sort=popular')
  })
})

describe('RPC mapping', () => {
  it('maps UI query onto search_offers parameters', () => {
    const query = parseExploreParams({ q: 'phone', type: 'installment', valid: 'today', verified: '1', mycards: '1', min: '10', budget: '80000' })
    const rpc = exploreQueryToSearchParamsForRpc(query, ['card-1', 'card-2'])
    expect(rpc).toMatchObject({
      q: 'phone',
      installments: true,
      verified: true,
      minDiscount: 10,
      maxMinPurchase: 80000,
      myCards: ['card-1', 'card-2'],
      sort: 'recommended',
      page: 1,
      perPage: 12,
    })
    expect(rpc.validOn).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('maps weekend validity to the weekend flag', () => {
    const rpc = exploreQueryToSearchParamsForRpc(parseExploreParams({ valid: 'weekend' }))
    expect(rpc.weekend).toBe(true)
  })

  it('counts active filters', () => {
    expect(countActiveFilters(parseExploreParams({ bank: 'boc', verified: '1' }))).toBe(2)
    expect(countActiveFilters(parseExploreParams({}))).toBe(0)
  })
})
