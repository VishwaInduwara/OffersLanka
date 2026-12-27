import { describe, expect, it } from 'vitest'
import { calculateDiscount, calculateInstallment, flatEquivalentRate, haversineKm } from '@/lib/calculations'

describe('calculateDiscount', () => {
  it('applies a simple percentage discount', () => {
    const result = calculateDiscount({ discountType: 'percentage', discountPercent: 10, minPurchase: 0 }, 5000)
    expect(result.eligible).toBe(true)
    expect(result.savings).toBe(500)
    expect(result.payAtCounter).toBe(4500)
    expect(result.effectiveRate).toBe(10)
  })

  it('caps a percentage discount at the maximum discount', () => {
    const result = calculateDiscount({ discountType: 'percentage', discountPercent: 25, maxDiscount: 5000, minPurchase: 6000 }, 40000)
    expect(result.savings).toBe(5000)
    expect(result.payAtCounter).toBe(35000)
    expect(result.explanation).toMatch(/Capped at/)
  })

  it('reports ineligible below the minimum spend', () => {
    const result = calculateDiscount({ discountType: 'fixed', fixedAmount: 400, minPurchase: 2000 }, 1500)
    expect(result.eligible).toBe(false)
    expect(result.savings).toBe(0)
    expect(result.payAtCounter).toBe(1500)
    expect(result.explanation).toMatch(/Minimum spend/)
  })

  it('handles percentage cashback with a cap and keeps the counter amount unchanged', () => {
    const result = calculateDiscount({ discountType: 'cashback', discountPercent: 10, maxDiscount: 3000, minPurchase: 10000 }, 20000)
    expect(result.eligible).toBe(true)
    expect(result.savings).toBe(2000)
    expect(result.payAtCounter).toBe(20000)
  })

  it('handles fixed cashback amounts', () => {
    const result = calculateDiscount({ discountType: 'cashback', cashbackAmount: 2500, minPurchase: 40000 }, 45000)
    expect(result.savings).toBe(2500)
    expect(result.payAtCounter).toBe(45000)
  })

  it('never saves more than the purchase amount', () => {
    const result = calculateDiscount({ discountType: 'fixed', fixedAmount: 5000, minPurchase: 0 }, 3000)
    expect(result.savings).toBe(3000)
    expect(result.payAtCounter).toBe(0)
  })
})

describe('calculateInstallment', () => {
  it('splits principal evenly for 0% interest', () => {
    const result = calculateInstallment({ amount: 120000, months: 12, method: 'zero', annualRate: 0, processingFee: 0 })
    expect(result.monthly).toBe(10000)
    expect(result.totalInterest).toBe(0)
    expect(result.totalPayable).toBe(120000)
  })

  it('calculates flat-rate interest on the principal', () => {
    const result = calculateInstallment({ amount: 120000, months: 12, method: 'flat', annualRate: 12, processingFee: 500 })
    expect(result.totalInterest).toBe(14400)
    expect(result.monthly).toBe(11200)
    expect(result.totalPayable).toBe(134900)
    expect(result.processingFee).toBe(500)
  })

  it('calculates reducing-balance EMI with the amortising formula', () => {
    const result = calculateInstallment({ amount: 120000, months: 12, method: 'reducing', annualRate: 16 })
    // EMI = P*r / (1 - (1+r)^-n), r = 0.16/12
    expect(result.monthly).toBeGreaterThan(10870)
    expect(result.monthly).toBeLessThan(10900)
    expect(result.totalInterest).toBeCloseTo(result.monthly * 12 - 120000, 1)
    expect(result.totalPayable).toBeCloseTo(120000 + result.totalInterest, 1)
  })

  it('treats a non-zero flat rate under zero method as no interest', () => {
    const result = calculateInstallment({ amount: 60000, months: 6, method: 'zero', annualRate: 12 })
    expect(result.totalInterest).toBe(0)
  })

  it('converts a reducing rate to a flat-equivalent rate', () => {
    const flat = flatEquivalentRate(16, 12)
    expect(flat).toBeGreaterThan(8)
    expect(flat).toBeLessThan(10)
  })

  it('handles a zero amount without throwing', () => {
    const result = calculateInstallment({ amount: 0, months: 12, method: 'reducing', annualRate: 16 })
    expect(result.monthly).toBe(0)
    expect(result.totalPayable).toBe(0)
  })
})

describe('haversineKm', () => {
  it('computes Colombo to Kandy as roughly 95 km', () => {
    const km = haversineKm({ latitude: 6.9271, longitude: 79.8612 }, { latitude: 7.2906, longitude: 80.6337 })
    expect(km).toBeGreaterThan(90)
    expect(km).toBeLessThan(100)
  })
})
