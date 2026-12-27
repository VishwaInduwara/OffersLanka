'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'
import { saveOfferAction } from '@/app/actions/admin'
import { WEEKDAY_LONG } from '@/lib/format'
import { cn } from '@/lib/utils'

const inputClass =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20'
const labelClass = 'mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase'

export type OfferFormValues = {
  id?: string
  title: string
  slug: string
  description: string
  merchant_id: string
  bank_id: string
  discount_type: 'percentage' | 'fixed' | 'cashback' | 'installment'
  discount_percent: string
  fixed_amount: string
  cashback_amount: string
  max_discount: string
  min_purchase: string
  start_date: string
  end_date: string
  valid_weekdays: number[]
  online_only: boolean
  promo_code: string
  terms: string
  redemption_instructions: string
  source_url: string
  status: 'draft' | 'pending_review' | 'published' | 'rejected' | 'expired' | 'archived'
  verification_status: 'verified' | 'unverified'
  is_featured: boolean
  category_ids: string[]
  card_kinds: string[]
}

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 120)

const toNumberOrNull = (value: string): number | null => {
  if (value.trim() === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

export function OfferForm({
  initial,
  merchants,
  banks,
  categories,
}: {
  initial: OfferFormValues
  merchants: { id: string; name: string }[]
  banks: { id: string; name: string; short_name: string }[]
  categories: { id: string; name: string }[]
}) {
  const router = useRouter()
  const [form, setForm] = useState<OfferFormValues>(initial)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function set<K extends keyof OfferFormValues>(key: K, value: OfferFormValues[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function toggleIn(key: 'valid_weekdays' | 'category_ids' | 'card_kinds', value: number | string) {
    setForm((f) => {
      const list = f[key] as (number | string)[]
      const next = list.includes(value as never) ? list.filter((v) => v !== value) : [...list, value]
      return { ...f, [key]: next } as OfferFormValues
    })
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (form.end_date < form.start_date) {
      setError('End date must be on or after the start date.')
      return
    }
    startTransition(async () => {
      const result = await saveOfferAction({
        ...(form.id ? { id: form.id } : {}),
        title: form.title,
        slug: form.slug || slugify(form.title),
        description: form.description,
        merchant_id: form.merchant_id,
        bank_id: form.bank_id,
        discount_type: form.discount_type,
        discount_percent: toNumberOrNull(form.discount_percent),
        fixed_amount: toNumberOrNull(form.fixed_amount),
        cashback_amount: toNumberOrNull(form.cashback_amount),
        max_discount: toNumberOrNull(form.max_discount),
        min_purchase: Number(form.min_purchase) || 0,
        start_date: form.start_date,
        end_date: form.end_date,
        valid_weekdays: form.valid_weekdays,
        online_only: form.online_only,
        promo_code: form.promo_code || null,
        terms: form.terms || null,
        redemption_instructions: form.redemption_instructions || null,
        source_url: form.source_url || null,
        status: form.status,
        verification_status: form.verification_status,
        is_featured: form.is_featured,
        category_ids: form.category_ids,
        card_kinds: form.card_kinds,
      })
      if (!result.ok) {
        setError(result.error)
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? 'Offer saved')
      router.push('/admin/offers')
      router.refresh()
    })
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {error && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive">
          {error}
        </p>
      )}

      <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-base font-bold">Basics</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label htmlFor="of-title" className={labelClass}>
              Title
            </label>
            <input
              id="of-title"
              value={form.title}
              onChange={(e) => {
                set('title', e.target.value)
                if (!form.id && (!form.slug || form.slug === slugify(initial.title))) set('slug', slugify(e.target.value))
              }}
              required
              maxLength={140}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="of-slug" className={labelClass}>
              URL slug
            </label>
            <input id="of-slug" value={form.slug} onChange={(e) => set('slug', e.target.value)} required className={cn(inputClass, 'font-mono text-xs')} />
          </div>
          <div>
            <label htmlFor="of-merchant" className={labelClass}>
              Merchant
            </label>
            <select id="of-merchant" value={form.merchant_id} onChange={(e) => set('merchant_id', e.target.value)} required className={inputClass}>
              <option value="">Choose a merchant…</option>
              {merchants.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="of-bank" className={labelClass}>
              Bank (optional)
            </label>
            <select id="of-bank" value={form.bank_id} onChange={(e) => set('bank_id', e.target.value)} className={inputClass}>
              <option value="">Merchant-wide (any card)</option>
              {banks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="of-source" className={labelClass}>
              Official source URL (optional)
            </label>
            <input id="of-source" type="url" value={form.source_url} onChange={(e) => set('source_url', e.target.value)} placeholder="https://…" className={inputClass} />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="of-description" className={labelClass}>
              Short description
            </label>
            <textarea id="of-description" value={form.description} onChange={(e) => set('description', e.target.value)} rows={2} maxLength={2000} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20" />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-base font-bold">Discount</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="of-type" className={labelClass}>
              Offer type
            </label>
            <select id="of-type" value={form.discount_type} onChange={(e) => set('discount_type', e.target.value as OfferFormValues['discount_type'])} className={inputClass}>
              <option value="percentage">Percentage discount</option>
              <option value="fixed">Flat amount off</option>
              <option value="cashback">Cashback</option>
              <option value="installment">Installment plan</option>
            </select>
          </div>
          <div>
            <label htmlFor="of-percent" className={labelClass}>
              Discount / cashback %
            </label>
            <input id="of-percent" type="number" min={0} max={100} step={0.5} value={form.discount_percent} onChange={(e) => set('discount_percent', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="of-fixed" className={labelClass}>
              Flat amount (Rs.)
            </label>
            <input id="of-fixed" type="number" min={0} step={100} value={form.fixed_amount} onChange={(e) => set('fixed_amount', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="of-cashback" className={labelClass}>
              Fixed cashback (Rs.)
            </label>
            <input id="of-cashback" type="number" min={0} step={100} value={form.cashback_amount} onChange={(e) => set('cashback_amount', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="of-cap" className={labelClass}>
              Maximum discount (Rs.)
            </label>
            <input id="of-cap" type="number" min={0} step={500} value={form.max_discount} onChange={(e) => set('max_discount', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="of-min" className={labelClass}>
              Minimum spend (Rs.)
            </label>
            <input id="of-min" type="number" min={0} step={500} value={form.min_purchase} onChange={(e) => set('min_purchase', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="of-promo" className={labelClass}>
              Promo code (optional)
            </label>
            <input id="of-promo" value={form.promo_code} onChange={(e) => set('promo_code', e.target.value)} maxLength={40} className={cn(inputClass, 'font-mono uppercase')} />
          </div>
          <div>
            <label htmlFor="of-start" className={labelClass}>
              Valid from
            </label>
            <input id="of-start" type="date" value={form.start_date} onChange={(e) => set('start_date', e.target.value)} required className={inputClass} />
          </div>
          <div>
            <label htmlFor="of-end" className={labelClass}>
              Valid until
            </label>
            <input id="of-end" type="date" value={form.end_date} onChange={(e) => set('end_date', e.target.value)} required className={inputClass} />
          </div>
        </div>

        <fieldset>
          <legend className={labelClass}>Valid days</legend>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAY_LONG.map((label, index) => {
              const active = form.valid_weekdays.includes(index)
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleIn('valid_weekdays', index)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                    active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:bg-muted',
                  )}
                >
                  {label.slice(0, 3)}
                </button>
              )
            })}
          </div>
        </fieldset>

        <label className="flex items-center gap-2.5 text-sm">
          <input type="checkbox" checked={form.online_only} onChange={(e) => set('online_only', e.target.checked)} className="size-4 accent-[var(--primary)]" />
          Online only (no in-store redemptions)
        </label>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-base font-bold">Eligibility & categories</h2>
        <fieldset>
          <legend className={labelClass}>Categories</legend>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => {
              const active = form.category_ids.includes(cat.id)
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleIn('category_ids', cat.id)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                    active ? 'border-primary bg-accent text-accent-foreground' : 'border-border bg-background hover:bg-muted',
                  )}
                >
                  {cat.name}
                </button>
              )
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend className={labelClass}>Card types eligible at the selected bank</legend>
          <p className="mb-2 text-xs text-muted-foreground">
            Leave empty to make the offer available on every card from the selected bank. Ignored for merchant-wide offers.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(['credit', 'debit', 'prepaid'] as const).map((kind) => {
              const active = form.card_kinds.includes(kind)
              return (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleIn('card_kinds', kind)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-colors',
                    active ? 'border-primary bg-accent text-accent-foreground' : 'border-border bg-background hover:bg-muted',
                  )}
                >
                  {kind}
                </button>
              )
            })}
          </div>
        </fieldset>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-base font-bold">Terms & publishing</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="of-terms" className={labelClass}>
              Terms & conditions
            </label>
            <textarea id="of-terms" value={form.terms} onChange={(e) => set('terms', e.target.value)} rows={3} maxLength={2000} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20" />
          </div>
          <div>
            <label htmlFor="of-redeem" className={labelClass}>
              Redemption instructions
            </label>
            <textarea id="of-redeem" value={form.redemption_instructions} onChange={(e) => set('redemption_instructions', e.target.value)} rows={3} maxLength={2000} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20" />
          </div>
          <div>
            <label htmlFor="of-status" className={labelClass}>
              Status
            </label>
            <select id="of-status" value={form.status} onChange={(e) => set('status', e.target.value as OfferFormValues['status'])} className={inputClass}>
              <option value="draft">Draft</option>
              <option value="pending_review">Pending review</option>
              <option value="published">Published</option>
              <option value="rejected">Rejected</option>
              <option value="archived">Archived</option>
              <option value="expired">Expired</option>
            </select>
          </div>
          <div>
            <label htmlFor="of-verification" className={labelClass}>
              Verification
            </label>
            <select id="of-verification" value={form.verification_status} onChange={(e) => set('verification_status', e.target.value as OfferFormValues['verification_status'])} className={inputClass}>
              <option value="unverified">Unverified</option>
              <option value="verified">Verified</option>
            </select>
          </div>
        </div>
        <label className="flex items-center gap-2.5 text-sm">
          <input type="checkbox" checked={form.is_featured} onChange={(e) => set('is_featured', e.target.checked)} className="size-4 accent-[var(--primary)]" />
          Feature this offer on the home page
        </label>
      </section>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-70"
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />}
          {pending ? 'Saving…' : form.id ? 'Save changes' : 'Create offer'}
        </button>
        <p className="text-xs text-muted-foreground">Saving writes an audit log entry and an offer version snapshot.</p>
      </div>
    </form>
  )
}
