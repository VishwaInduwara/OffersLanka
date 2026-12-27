import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { assertAllowedUrl, parseHtmlOffers, parseJsonOffers, SourceError } from '@/lib/collectors/adapters'
import { heuristicExtract } from '@/lib/collectors/extract'

const fixtures = path.join(process.cwd(), 'lib', 'collectors', 'fixtures')

describe('source URL guards', () => {
  it('allows https URLs on the registered domain and subdomains', () => {
    expect(assertAllowedUrl('https://fixtures.offerslanka.lk/promos', 'offerslanka.lk').hostname).toBe('fixtures.offerslanka.lk')
    expect(assertAllowedUrl('https://offerslanka.lk/x', 'offerslanka.lk').hostname).toBe('offerslanka.lk')
  })

  it('rejects http URLs and other domains', () => {
    expect(() => assertAllowedUrl('http://offerslanka.lk/x', 'offerslanka.lk')).toThrow(SourceError)
    expect(() => assertAllowedUrl('https://evil.example.com/x', 'offerslanka.lk')).toThrow(SourceError)
    expect(() => assertAllowedUrl('https://notofferslanka.lk/x', 'offerslanka.lk')).toThrow(SourceError)
  })
})

describe('HTML adapter', () => {
  const html = readFileSync(path.join(fixtures, 'demo-bank-offers.html'), 'utf8')
  const candidates = parseHtmlOffers(html)

  it('extracts each offer block with structured attributes', () => {
    expect(candidates).toHaveLength(4)
    expect(candidates[0].title).toMatch(/12% off groceries/)
    expect(candidates[0].merchantName).toBe('Green Basket Supermarket')
    expect(candidates[0].bankName).toBe('Sampath Bank')
    expect(candidates[0].discountText).toBe('12% off')
    expect(candidates[0].expiresText).toBe('2027-02-28')
  })

  it('parses only https links', () => {
    expect(candidates[0].sourceUrl).toMatch(/^https:\/\//)
  })
})

describe('JSON adapter', () => {
  const json = readFileSync(path.join(fixtures, 'demo-merchant-promos.json'), 'utf8')
  const candidates = parseJsonOffers(json)

  it('extracts offers from the feed', () => {
    expect(candidates).toHaveLength(3)
    expect(candidates[0].merchantName).toBe('Island Gadget Hub')
    expect(candidates[1].bankName).toBeNull()
  })

  it('rejects invalid JSON with a SourceError', () => {
    expect(() => parseJsonOffers('{not json')).toThrow(SourceError)
  })
})

describe('heuristic extraction', () => {
  it('reads a capped percentage with minimum spend, bank and date', () => {
    const result = heuristicExtract({
      title: '12% off groceries with Sampath credit cards',
      description: 'Maximum discount Rs. 3,000 on spends over Rs. 4,000 at all outlets.',
      merchantName: 'Green Basket Supermarket',
      bankName: 'Sampath Bank',
      discountText: '12% off',
      expiresText: '2027-02-28',
      sourceUrl: null,
      rawText: '',
    })
    expect(result).not.toBeNull()
    expect(result).toMatchObject({
      discount_type: 'percentage',
      discount_percent: 12,
      max_discount: 3000,
      min_purchase: 4000,
      bank_name: 'Sampath Bank',
      merchant_name: 'Green Basket Supermarket',
      end_date: '2027-02-28',
      confidence: 0.45,
      method: 'heuristic',
    })
  })

  it('detects cashback offers and promo codes', () => {
    const result = heuristicExtract({
      title: '10% cashback on salon packages',
      description: 'Maximum cashback Rs. 2,500 on spends over Rs. 6,000. Use promo code GLOW10 when paying online.',
      merchantName: 'Glow Beauty Bar',
      bankName: "People's Bank",
      discountText: '10% cashback',
      expiresText: '2027-02-10',
      sourceUrl: null,
      rawText: '',
    })
    expect(result).toMatchObject({ discount_type: 'cashback', discount_percent: 10, promo_code: 'GLOW10', max_discount: 2500 })
  })

  it('returns null when no discount value can be found', () => {
    const result = heuristicExtract({
      title: 'Members exclusive event',
      description: 'Ask in store for details.',
      merchantName: 'Some Merchant',
      bankName: null,
      discountText: null,
      expiresText: null,
      sourceUrl: null,
      rawText: '',
    })
    expect(result).toBeNull()
  })
})
