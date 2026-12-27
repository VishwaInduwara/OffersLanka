'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Calculator, Percent, Wallet } from 'lucide-react'
import { calculateDiscount, calculateInstallment, flatEquivalentRate } from '@/lib/calculations'
import { formatCurrency, formatPercent } from '@/lib/format'
import type { DiscountType, InterestMethod } from '@/types'
import { cn } from '@/lib/utils'

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm font-medium tabular-nums outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20'
const labelClass = 'mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase'
const fieldsetBox = 'rounded-2xl border border-border bg-card p-5 sm:p-6'

type Tab = 'savings' | 'installment'

export function CalculatorTabs({ initialTab = 'savings' }: { initialTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab)

  const tabs: { id: Tab; label: string; icon: typeof Percent }[] = [
    { id: 'savings', label: 'Savings calculator', icon: Percent },
    { id: 'installment', label: 'Installment calculator', icon: Wallet },
  ]

  return (
    <div>
      <div role="tablist" aria-label="Calculators" className="inline-flex rounded-xl border border-border bg-card p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              tab === t.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            <t.icon className="size-4" aria-hidden="true" />
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'savings' && (
        <div role="tabpanel" id="panel-savings" aria-labelledby="tab-savings" className="mt-5">
          <SavingsTool />
        </div>
      )}
      {tab === 'installment' && (
        <div role="tabpanel" id="panel-installment" aria-labelledby="tab-installment" className="mt-5">
          <InstallmentTool />
        </div>
      )}
    </div>
  )
}

function SavingsTool() {
  const [type, setType] = useState<DiscountType>('percentage')
  const [amount, setAmount] = useState('25000')
  const [percent, setPercent] = useState('15')
  const [fixed, setFixed] = useState('1000')
  const [cap, setCap] = useState('5000')
  const [minPurchase, setMinPurchase] = useState('5000')

  const result = useMemo(
    () =>
      calculateDiscount(
        {
          discountType: type,
          discountPercent: Number(percent) || 0,
          fixedAmount: Number(fixed) || 0,
          cashbackAmount: Number(fixed) || 0,
          maxDiscount: cap.trim() === '' ? null : Number(cap),
          minPurchase: Number(minPurchase) || 0,
        },
        Number(amount) || 0,
      ),
    [type, amount, percent, fixed, cap, minPurchase],
  )

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <fieldset className={fieldsetBox}>
        <legend className="sr-only">Discount details</legend>
        <div className="space-y-4">
          <div>
            <label htmlFor="sav-type" className={labelClass}>
              Offer type
            </label>
            <select id="sav-type" value={type} onChange={(e) => setType(e.target.value as DiscountType)} className={inputClass}>
              <option value="percentage">Percentage discount</option>
              <option value="fixed">Flat amount off</option>
              <option value="cashback">Cashback</option>
              <option value="installment">Installment offer with a discount</option>
            </select>
          </div>

          <div>
            <label htmlFor="sav-amount" className={labelClass}>
              Purchase amount (Rs.)
            </label>
            <input id="sav-amount" type="number" min={0} step={500} value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />
          </div>

          {(type === 'percentage' || type === 'cashback' || type === 'installment') && (
            <div>
              <label htmlFor="sav-percent" className={labelClass}>
                {type === 'cashback' ? 'Cashback rate (%)' : 'Discount (%)'}
              </label>
              <input id="sav-percent" type="number" min={0} max={100} step={0.5} value={percent} onChange={(e) => setPercent(e.target.value)} className={inputClass} />
            </div>
          )}

          {type === 'fixed' && (
            <div>
              <label htmlFor="sav-fixed" className={labelClass}>
                Flat discount (Rs.)
              </label>
              <input id="sav-fixed" type="number" min={0} step={100} value={fixed} onChange={(e) => setFixed(e.target.value)} className={inputClass} />
            </div>
          )}

          {type === 'cashback' && (
            <div>
              <label htmlFor="sav-cash-fixed" className={labelClass}>
                Fixed cashback (Rs.) — used when rate is 0
              </label>
              <input id="sav-cash-fixed" type="number" min={0} step={100} value={fixed} onChange={(e) => setFixed(e.target.value)} className={inputClass} />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sav-cap" className={labelClass}>
                Max discount (Rs.)
              </label>
              <input id="sav-cap" type="number" min={0} step={500} value={cap} onChange={(e) => setCap(e.target.value)} placeholder="No cap" className={inputClass} />
            </div>
            <div>
              <label htmlFor="sav-min" className={labelClass}>
                Min spend (Rs.)
              </label>
              <input id="sav-min" type="number" min={0} step={500} value={minPurchase} onChange={(e) => setMinPurchase(e.target.value)} className={inputClass} />
            </div>
          </div>
        </div>
      </fieldset>

      <section aria-live="polite" className={fieldsetBox}>
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <Calculator className="size-4 text-primary" aria-hidden="true" />
          Result
        </h2>
        <dl className="mt-4 overflow-hidden rounded-xl border border-border">
          <div className="flex items-center justify-between gap-3 bg-savings-soft px-4 py-3.5">
            <dt className="text-sm font-medium text-savings-foreground">You save</dt>
            <dd className="font-display text-2xl font-extrabold text-savings tabular-nums">
              {result.eligible ? formatCurrency(result.savings) : '—'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm">
            <dt className="text-muted-foreground">Pay at the counter</dt>
            <dd className="font-semibold tabular-nums">{formatCurrency(result.payAtCounter)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm">
            <dt className="text-muted-foreground">Effective saving rate</dt>
            <dd className="font-semibold tabular-nums">{formatPercent(result.effectiveRate)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{result.explanation}</p>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Cashback is credited separately, so &ldquo;pay at the counter&rdquo; stays at the full amount for cashback offers.
        </p>
        <Link href="/explore" className="mt-4 inline-flex text-sm font-semibold text-primary hover:underline">
          Find real offers that match
        </Link>
      </section>
    </div>
  )
}

const TENURES = [3, 6, 12, 18, 24, 36]

function InstallmentTool() {
  const [amount, setAmount] = useState('120000')
  const [months, setMonths] = useState(12)
  const [method, setMethod] = useState<InterestMethod>('zero')
  const [rate, setRate] = useState('16')
  const [fee, setFee] = useState('0')

  const amountNum = Number(amount) || 0
  const rateNum = Number(rate) || 0
  const feeNum = Number(fee) || 0

  const result = useMemo(
    () => calculateInstallment({ amount: amountNum, months, method, annualRate: rateNum, processingFee: feeNum }),
    [amountNum, months, method, rateNum, feeNum],
  )

  const comparison = useMemo(
    () =>
      (['zero', 'flat', 'reducing'] as InterestMethod[]).map((m) => ({
        method: m,
        result: calculateInstallment({ amount: amountNum, months, method: m, annualRate: rateNum, processingFee: feeNum }),
      })),
    [amountNum, months, rateNum, feeNum],
  )

  const METHOD_LABELS: Record<InterestMethod, string> = {
    zero: '0% interest (zero)',
    flat: 'Flat rate',
    reducing: 'Reducing balance',
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <fieldset className={fieldsetBox}>
        <legend className="sr-only">Installment details</legend>
        <div className="space-y-4">
          <div>
            <label htmlFor="inst-amount" className={labelClass}>
              Purchase amount (Rs.)
            </label>
            <input id="inst-amount" type="number" min={0} step={1000} value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="inst-months" className={labelClass}>
                Tenure
              </label>
              <select id="inst-months" value={months} onChange={(e) => setMonths(Number(e.target.value))} className={inputClass}>
                {TENURES.map((m) => (
                  <option key={m} value={m}>
                    {m} months
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="inst-method" className={labelClass}>
                Interest method
              </label>
              <select id="inst-method" value={method} onChange={(e) => setMethod(e.target.value as InterestMethod)} className={inputClass}>
                <option value="zero">0% interest</option>
                <option value="flat">Flat rate</option>
                <option value="reducing">Reducing balance</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="inst-rate" className={labelClass}>
                Annual rate (%)
              </label>
              <input
                id="inst-rate"
                type="number"
                min={0}
                step={0.5}
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                disabled={method === 'zero'}
                className={cn(inputClass, method === 'zero' && 'opacity-50')}
              />
            </div>
            <div>
              <label htmlFor="inst-fee" className={labelClass}>
                Processing fee (Rs.)
              </label>
              <input id="inst-fee" type="number" min={0} step={100} value={fee} onChange={(e) => setFee(e.target.value)} className={inputClass} />
            </div>
          </div>
        </div>
      </fieldset>

      <section aria-live="polite" className={fieldsetBox}>
        <h2 className="font-display text-lg font-bold">Monthly installment</h2>
        <p className="mt-1 font-display text-3xl font-extrabold tracking-tight tabular-nums">{formatCurrency(result.monthly)}</p>
        <p className="text-xs text-muted-foreground">per month for {months} months</p>

        <dl className="mt-4 space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Principal</dt>
            <dd className="font-medium tabular-nums">{formatCurrency(result.principal)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Total interest</dt>
            <dd className="font-medium tabular-nums">{formatCurrency(result.totalInterest)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Processing fee</dt>
            <dd className="font-medium tabular-nums">{formatCurrency(result.processingFee)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-border pt-2.5">
            <dt className="font-semibold">Total payable</dt>
            <dd className="font-bold tabular-nums">{formatCurrency(result.totalPayable)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Extra cost over purchase</dt>
            <dd className="font-medium tabular-nums">{formatPercent(result.extraCostRate)}</dd>
          </div>
        </dl>

        <p className="mt-3 rounded-xl bg-muted/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground">{result.formula}</p>
        {method === 'reducing' && rateNum > 0 && (
          <p className="mt-1.5 text-xs text-muted-foreground">
            Equivalent flat rate: {formatPercent(flatEquivalentRate(rateNum, months))} — useful for comparing with flat-rate plans.
          </p>
        )}
      </section>

      <section className="lg:col-span-2">
        <h2 className="mb-3 font-display text-lg font-bold">Compare methods for {formatCurrency(amountNum)} over {months} months</h2>
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[36rem] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs tracking-wide text-muted-foreground uppercase">
                <th className="p-3.5 font-semibold">Method</th>
                <th className="p-3.5 text-right font-semibold">Monthly</th>
                <th className="p-3.5 text-right font-semibold">Interest</th>
                <th className="p-3.5 text-right font-semibold">Total payable</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map(({ method: m, result: r }) => (
                <tr key={m} className={cn('border-b border-border last:border-b-0', m === method && 'bg-accent/60')}>
                  <th scope="row" className="p-3.5 text-left font-medium">
                    {METHOD_LABELS[m]}
                    {m === method && <span className="ml-2 text-[10px] font-bold tracking-wide text-primary uppercase">Selected</span>}
                  </th>
                  <td className="p-3.5 text-right tabular-nums">{formatCurrency(r.monthly)}</td>
                  <td className="p-3.5 text-right tabular-nums">{formatCurrency(r.totalInterest)}</td>
                  <td className="p-3.5 text-right font-semibold tabular-nums">{formatCurrency(r.totalPayable)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Estimates assume the annual rate applies to the full tenure and a once-off processing fee. Banks may calculate
          on the original purchase or the charged amount — see each{' '}
          <Link href="/categories/installment-plans" className="font-medium text-primary hover:underline">
            installment offer
          </Link>{' '}
          for the exact basis, and confirm with your issuer before paying.
        </p>
      </section>
    </div>
  )
}
