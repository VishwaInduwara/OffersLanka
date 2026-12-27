import type { DiscountType, InterestMethod } from '@/types'

export type DiscountInput = {
  discountType: DiscountType
  discountPercent?: number | string | null
  fixedAmount?: number | string | null
  cashbackAmount?: number | string | null
  maxDiscount?: number | string | null
  minPurchase?: number | string | null
}

export type DiscountResult = {
  /** True when the purchase amount meets the offer's minimum spend. */
  eligible: boolean
  /** Amount saved on this purchase (never negative, never more than the amount). */
  savings: number
  /** What the cardholder actually pays after the immediate discount (cashback is not deducted at the till). */
  payAtCounter: number
  /** Effective percentage saved on the purchase amount. */
  effectiveRate: number
  /** Human readable explanation of how the saving was derived. */
  explanation: string
}

const num = (v: number | string | null | undefined): number | null => {
  if (v === null || v === undefined || v === '') return null
  const n = typeof v === 'string' ? Number(v) : v
  return Number.isFinite(n) ? n : null
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

/**
 * Calculates the saving a cardholder gets from an offer for a given purchase amount.
 * Pure and side-effect free so it can be unit tested and reused on client & server.
 */
export function calculateDiscount(input: DiscountInput, amount: number): DiscountResult {
  const minPurchase = num(input.minPurchase) ?? 0
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0
  const pct = num(input.discountPercent)
  const fixed = num(input.fixedAmount)
  const cashback = num(input.cashbackAmount)
  const cap = num(input.maxDiscount)

  if (safeAmount < minPurchase) {
    return {
      eligible: false,
      savings: 0,
      payAtCounter: safeAmount,
      effectiveRate: 0,
      explanation: minPurchase > 0 ? `Minimum spend of Rs. ${minPurchase.toLocaleString('en-LK')} not met.` : 'Enter a purchase amount.',
    }
  }

  let savings = 0
  let explanation = ''

  const applyCap = (value: number): number => {
    if (cap !== null && cap > 0 && value > cap) {
      explanation += ` Capped at Rs. ${cap.toLocaleString('en-LK')}.`
      return cap
    }
    return value
  }

  switch (input.discountType) {
    case 'percentage': {
      const rate = pct ?? 0
      savings = applyCap(round2((safeAmount * rate) / 100))
      explanation = `${rate}% off Rs. ${safeAmount.toLocaleString('en-LK')}.${explanation}`
      break
    }
    case 'fixed': {
      savings = applyCap(fixed ?? 0)
      explanation = `Flat Rs. ${(fixed ?? 0).toLocaleString('en-LK')} off.${explanation}`
      break
    }
    case 'cashback': {
      if (pct !== null && pct > 0) {
        savings = applyCap(round2((safeAmount * pct) / 100))
        explanation = `${pct}% cashback on Rs. ${safeAmount.toLocaleString('en-LK')}.${explanation}`
      } else {
        savings = applyCap(cashback ?? fixed ?? 0)
        explanation = `Rs. ${(cashback ?? fixed ?? 0).toLocaleString('en-LK')} cashback.${explanation}`
      }
      break
    }
    case 'installment': {
      // Installment offers are primarily about payment terms; any % discount still applies.
      if (pct !== null && pct > 0) {
        savings = applyCap(round2((safeAmount * pct) / 100))
        explanation = `${pct}% off with an installment plan.${explanation}`
      } else {
        savings = 0
        explanation = 'No upfront discount — the benefit is the installment plan itself.'
      }
      break
    }
  }

  savings = Math.min(Math.max(round2(savings), 0), safeAmount)
  const payAtCounter = input.discountType === 'cashback' ? safeAmount : round2(safeAmount - savings)

  return {
    eligible: true,
    savings,
    payAtCounter,
    effectiveRate: safeAmount > 0 ? round2((savings / safeAmount) * 100) : 0,
    explanation: explanation.trim(),
  }
}

export type InstallmentInput = {
  amount: number
  months: number
  method: InterestMethod
  annualRate: number
  processingFee?: number | null
}

export type InstallmentResult = {
  principal: number
  months: number
  /** Regular monthly installment. */
  monthly: number
  totalInterest: number
  processingFee: number
  /** Everything the cardholder pays: principal + interest + fees. */
  totalPayable: number
  /** Extra cost above the purchase amount, as a percentage of principal. */
  extraCostRate: number
  /** Amount saved vs. paying the same principal in full today (always 0 for these plans). */
  formula: string
}

/**
 * Computes installment terms.
 * - zero: no interest, principal split evenly.
 * - flat: interest = principal × annualRate × years, split evenly.
 * - reducing: standard amortising monthly payment on the reducing balance.
 */
export function calculateInstallment(input: InstallmentInput): InstallmentResult {
  const principal = Math.max(round2(Number.isFinite(input.amount) ? input.amount : 0), 0)
  const months = Math.max(Math.round(Number.isFinite(input.months) ? input.months : 0), 0)
  const annualRate = Math.max(num(input.annualRate) ?? 0, 0)
  const processingFee = Math.max(num(input.processingFee) ?? 0, 0)

  if (months <= 0 || principal <= 0) {
    return {
      principal,
      months,
      monthly: 0,
      totalInterest: 0,
      processingFee,
      totalPayable: principal + processingFee,
      extraCostRate: 0,
      formula: 'Enter an amount and a tenure to see the plan.',
    }
  }

  let monthly = 0
  let totalInterest = 0
  let formula = ''

  if (input.method === 'zero' || annualRate === 0) {
    monthly = round2(principal / months)
    totalInterest = 0
    formula = `Zero interest: Rs. ${principal.toLocaleString('en-LK')} ÷ ${months} months.`
  } else if (input.method === 'flat') {
    totalInterest = round2(principal * (annualRate / 100) * (months / 12))
    monthly = round2((principal + totalInterest) / months)
    formula = `Flat rate: principal × ${annualRate}% × ${months}/12 months.`
  } else {
    const r = annualRate / 100 / 12
    monthly = round2((principal * r) / (1 - Math.pow(1 + r, -months)))
    totalInterest = round2(monthly * months - principal)
    formula = `Reducing balance: EMI = P × r ÷ (1 − (1 + r)⁻ⁿ), r = ${annualRate}% ÷ 12.`
  }

  // Keep total consistent with the unrounded monthly payment to avoid 1-cent drift.
  const totalPayable = round2(principal + totalInterest + processingFee)
  const extraCostRate = principal > 0 ? round2(((totalInterest + processingFee) / principal) * 100) : 0

  return { principal, months, monthly, totalInterest, processingFee, totalPayable, extraCostRate, formula }
}

/** Annualised flat rate equivalent of a reducing-balance rate (useful for comparing methods). */
export function flatEquivalentRate(annualRate: number, months: number): number {
  if (months <= 0 || annualRate <= 0) return 0
  const r = annualRate / 100 / 12
  const emi = (r) / (1 - Math.pow(1 + r, -months)) // per unit principal
  const totalInterest = emi * months - 1
  return round2((totalInterest / (months / 12)) * 100)
}

export function haversineKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const R = 6371
  const dLat = toRad(b.latitude - a.latitude)
  const dLon = toRad(b.longitude - a.longitude)
  const lat1 = toRad(a.latitude)
  const lat2 = toRad(b.latitude)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10
}
