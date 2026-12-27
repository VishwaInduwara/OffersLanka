'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { submitMerchantOfferAction } from '@/app/actions/merchant'
import { todayInColombo } from '@/lib/format'
import type { Merchant } from '@/types'

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground shadow-sm outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20'
const labelClass = 'mb-1.5 block text-sm font-medium'

export function MerchantForm({ merchants }: { merchants: Merchant[] }) {
  const router = useRouter()
  const today = todayInColombo()
  const end = new Date(`${today}T00:00:00Z`)
  end.setUTCDate(end.getUTCDate() + 30)

  const [merchantId, setMerchantId] = useState(merchants[0]?.id ?? '')
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [description, setDescription] = useState('')
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState(end.toISOString().slice(0, 10))
  const [minSpend, setMinSpend] = useState('')
  const [promoCode, setPromoCode] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const result = await submitMerchantOfferAction({
        merchant_id: merchantId,
        title,
        description,
        discount_summary: summary,
        start_date: startDate,
        end_date: endDate,
        min_spend: minSpend.trim() === '' ? null : Number(minSpend),
        promo_code: promoCode.trim() || null,
      })
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
        return
      }
      setErrors({})
      toast.success(result.message)
      setTitle('')
      setSummary('')
      setDescription('')
      setMinSpend('')
      setPromoCode('')
      router.refresh()
    })
  }

  const fieldError = (key: string) =>
    errors[key] ? (
      <p className="mt-1.5 text-xs font-medium text-destructive">{errors[key]}</p>
    ) : null

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-card p-5" noValidate>
      <h2 className="font-display text-lg font-bold">Submit a promotion</h2>

      <div>
        <label htmlFor="mp-merchant" className={labelClass}>
          Merchant
        </label>
        <select id="mp-merchant" value={merchantId} onChange={(e) => setMerchantId(e.target.value)} className={inputClass}>
          {merchants.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        {fieldError('merchant_id')}
      </div>

      <div>
        <label htmlFor="mp-title" className={labelClass}>
          Promotion title
        </label>
        <input id="mp-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} className={inputClass} placeholder="e.g. 15% off weekend dining" />
        {fieldError('title')}
      </div>

      <div>
        <label htmlFor="mp-summary" className={labelClass}>
          Discount summary
        </label>
        <input id="mp-summary" value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={160} className={inputClass} placeholder="e.g. 15% off up to Rs. 3,000" />
        {fieldError('discount_summary')}
      </div>

      <div>
        <label htmlFor="mp-description" className={labelClass}>
          Details
        </label>
        <textarea
          id="mp-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          maxLength={800}
          className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
          placeholder="Eligible cards, outlets, exclusions, terms…"
        />
        {fieldError('description')}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="mp-start" className={labelClass}>
            Starts
          </label>
          <input id="mp-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor="mp-end" className={labelClass}>
            Ends
          </label>
          <input id="mp-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={inputClass} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="mp-min" className={labelClass}>
            Min. spend (Rs.)
          </label>
          <input id="mp-min" type="number" min={0} step={500} value={minSpend} onChange={(e) => setMinSpend(e.target.value)} className={inputClass} placeholder="Optional" />
        </div>
        <div>
          <label htmlFor="mp-promo" className={labelClass}>
            Promo code
          </label>
          <input id="mp-promo" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} maxLength={40} className={inputClass} placeholder="Optional" />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-70"
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Send className="size-4" aria-hidden="true" />}
        {pending ? 'Submitting…' : 'Submit for review'}
      </button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        We verify submissions against an official page or document from the merchant or bank before publishing.
      </p>
    </form>
  )
}
