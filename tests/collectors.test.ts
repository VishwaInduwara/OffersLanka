import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { assertAllowedUrl, parseHtmlOffers, parseJsonOffers, parseSourceCandidates, SourceError } from '@/lib/collectors/adapters'
import { heuristicExtract, parseOfferEndDate } from '@/lib/collectors/extract'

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

describe('Commercial Bank rewards adapter', () => {
  const html = `
    <a class="reward active" href="https://www.combank.lk/rewards-promotion/food/sample-dining-offer">
      <div class="offer-tag percentage"><p>Up to</p><p class="percentage">25%</p><p>Off</p></div>
      <div class="reward-content">
        <p class="category">Food &amp; Restaurants</p>
        <h3>Indulge in fine dining at Hilton Colombo with ComBank Cards</h3>
        <p class="valid-date"> Offer valid till 31st December 2026 </p>
      </div>
    </a>
    <a class="reward active" href="https://www.combank.lk/rewards-promotion/food/duplicate-offer">
      <div class="offer-tag percentage"><p>Up to</p><p class="percentage">25%</p><p>Off</p></div>
      <div class="reward-content">
        <p class="category">Food &amp; Restaurants</p>
        <h3>Indulge in fine dining at Hilton Colombo with ComBank Cards</h3>
        <p class="valid-date"> Offer valid till 31st December 2026 </p>
      </div>
    </a>
    <a class="reward active" href="/relative/not-allowed">
      <div class="reward-content"><h3>Relative link offer at Some Place</h3></div>
    </a>
  `

  it('reads title, discount, validity, category and official link from each card', () => {
    const candidates = parseSourceCandidates({ url: 'https://www.combank.lk/rewards-promotions', source_type: 'html', adapter_key: 'combank_rewards' }, html)
    expect(candidates).toHaveLength(1)
    expect(candidates[0]).toMatchObject({
      bankName: 'Commercial Bank of Ceylon',
      discountText: 'Up to25%Off',
      expiresText: 'Offer valid till 31st December 2026',
      category: 'Food & Restaurants',
      sourceUrl: 'https://www.combank.lk/rewards-promotion/food/sample-dining-offer',
    })
  })

  it('extracts real ComBank offers into verified-reviewable data', () => {
    const [candidate] = parseSourceCandidates({ url: 'https://www.combank.lk/rewards-promotions', source_type: 'html', adapter_key: 'combank_rewards' }, html)
    const offer = heuristicExtract(candidate)
    expect(offer).not.toBeNull()
    expect(offer).toMatchObject({
      discount_type: 'percentage',
      discount_percent: 25,
      merchant_name: 'Hilton Colombo',
      bank_name: 'Commercial Bank of Ceylon',
      end_date: '2026-12-31',
    })
  })
})

describe('offer end date parsing', () => {
  it('understands common Sri Lankan date phrasings', () => {
    expect(parseOfferEndDate('Offer valid till 31st December 2026')).toBe('2026-12-31')
    expect(parseOfferEndDate('Valid until 5 Jan 2027')).toBe('2027-01-05')
    expect(parseOfferEndDate('December 31, 2026')).toBe('2026-12-31')
    expect(parseOfferEndDate('2027-02-28')).toBe('2027-02-28')
    expect(parseOfferEndDate('while stocks last')).toBeNull()
  })

  it('ignores the bank name when guessing the merchant', () => {
    const offer = heuristicExtract({
      title: 'Enjoy unbeatable discounts with ComBank Cards when you pay using the MintPay App',
      description: 'Seasonal Offers · Offer valid till 30th December 2026',
      merchantName: null,
      bankName: 'Commercial Bank of Ceylon',
      discountText: 'Up to 30% Off',
      expiresText: 'Offers valid till 30th December 2026',
      sourceUrl: 'https://www.combank.lk/rewards-promotion/seasonal-offers/mintpay',
      rawText: 'Seasonal Offers. Enjoy unbeatable discounts with ComBank Cards when you pay using the MintPay App. Up to 30% Off.',
    })
    expect(offer?.merchant_name).toBe('MintPay App')
  })
})
