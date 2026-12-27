'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Download, Loader2, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { changePasswordAction, deleteAccountAction, updatePreferencesAction } from '@/app/actions/profile'
import { cn } from '@/lib/utils'

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground shadow-sm outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20'

const DISCOUNT_OPTIONS = [
  { value: 'percentage', label: 'Percentage discounts' },
  { value: 'fixed', label: 'Flat amount off' },
  { value: 'cashback', label: 'Cashback' },
  { value: 'installment', label: 'Installment plans' },
] as const

export type PreferencesDefaults = {
  budget: number | null
  discountTypes: string[]
  emailEnabled: boolean
  pushEnabled: boolean
  frequency: 'instant' | 'daily' | 'weekly'
  quietStart: string
  quietEnd: string
  consent: boolean
}

export function PreferencesForm({ defaults }: { defaults: PreferencesDefaults }) {
  const router = useRouter()
  const [budget, setBudget] = useState(defaults.budget !== null ? String(defaults.budget) : '')
  const [discountTypes, setDiscountTypes] = useState<string[]>(defaults.discountTypes)
  const [emailEnabled, setEmailEnabled] = useState(defaults.emailEnabled)
  const [pushEnabled, setPushEnabled] = useState(defaults.pushEnabled)
  const [frequency, setFrequency] = useState<'instant' | 'daily' | 'weekly'>(defaults.frequency)
  const [quietStart, setQuietStart] = useState(defaults.quietStart)
  const [quietEnd, setQuietEnd] = useState(defaults.quietEnd)
  const [consent, setConsent] = useState(defaults.consent)
  const [pending, startTransition] = useTransition()

  function toggle(value: string) {
    setDiscountTypes((list) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]))
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const result = await updatePreferencesAction({
        shopping_budget: budget.trim() === '' ? null : Number(budget),
        discount_types: discountTypes,
        email_enabled: emailEnabled,
        push_enabled: pushEnabled,
        frequency,
        quiet_hours_start: quietStart || null,
        quiet_hours_end: quietEnd || null,
        consent,
      })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? 'Preferences saved')
      router.refresh()
    })
  }

  return (
    <form onSubmit={submit} className="space-y-6 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div>
        <label htmlFor="pref-budget" className="mb-1.5 block text-sm font-medium">
          Typical monthly card spend
        </label>
        <div className="relative max-w-xs">
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-muted-foreground">Rs.</span>
          <input
            id="pref-budget"
            type="number"
            min={0}
            step={500}
            inputMode="numeric"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="25000"
            className={cn(inputClass, 'pl-11')}
          />
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">Used to hide offers whose minimum spend is above your budget.</p>
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Offer types you care about</legend>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          {DISCOUNT_OPTIONS.map((opt) => {
            const active = discountTypes.includes(opt.value)
            return (
              <label
                key={opt.value}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-sm transition-colors',
                  active ? 'border-primary bg-accent' : 'border-border hover:bg-muted',
                )}
              >
                {opt.label}
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggle(opt.value)}
                  className="size-4 accent-[var(--primary)]"
                />
              </label>
            )
          })}
        </div>
      </fieldset>

      <div className="border-t border-border pt-6">
        <h3 className="text-sm font-semibold">Notifications</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          We only send alerts you ask for. You can withdraw consent at any time.
        </p>

        <div className="mt-4 space-y-3">
          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border p-4">
            <span>
              <span className="block text-sm font-medium">Email alerts</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                New offers matching your cards and saved offers expiring soon.
              </span>
            </span>
            <input type="checkbox" checked={emailEnabled} onChange={(e) => setEmailEnabled(e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" />
          </label>
          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border p-4">
            <span>
              <span className="block text-sm font-medium">Browser notifications</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                Push alerts in supported browsers (requires browser permission).
              </span>
            </span>
            <input type="checkbox" checked={pushEnabled} onChange={(e) => setPushEnabled(e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" />
          </label>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="pref-frequency" className="mb-1.5 block text-sm font-medium">
              Frequency
            </label>
            <select
              id="pref-frequency"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as 'instant' | 'daily' | 'weekly')}
              className={inputClass}
            >
              <option value="instant">As it happens</option>
              <option value="daily">Daily digest</option>
              <option value="weekly">Weekly digest</option>
            </select>
          </div>
          <div>
            <label htmlFor="pref-quiet-start" className="mb-1.5 block text-sm font-medium">
              Quiet hours from
            </label>
            <input id="pref-quiet-start" type="time" value={quietStart} onChange={(e) => setQuietStart(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="pref-quiet-end" className="mb-1.5 block text-sm font-medium">
              Quiet hours until
            </label>
            <input id="pref-quiet-end" type="time" value={quietEnd} onChange={(e) => setQuietEnd(e.target.value)} className={inputClass} />
          </div>
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-muted/40 p-4">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" />
          <span className="text-sm leading-relaxed">I consent to receiving offer notifications from OffersLanka.</span>
        </label>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-70"
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />}
        {pending ? 'Saving…' : 'Save preferences'}
      </button>
    </form>
  )
}

export function PasswordForm() {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setError(null)
    startTransition(async () => {
      const result = await changePasswordAction({ password })
      if (!result.ok) {
        setError(result.error)
        return
      }
      setPassword('')
      setConfirm('')
      toast.success('Password changed')
    })
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6" noValidate>
      <div>
        <label htmlFor="sec-password" className="mb-1.5 block text-sm font-medium">
          New password
        </label>
        <input
          id="sec-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          className={inputClass}
          placeholder="At least 8 characters"
        />
      </div>
      <div>
        <label htmlFor="sec-confirm" className="mb-1.5 block text-sm font-medium">
          Confirm new password
        </label>
        <input
          id="sec-confirm"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          minLength={8}
          className={inputClass}
          placeholder="Repeat the password"
        />
      </div>
      {error && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-background px-5 text-sm font-semibold transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-70"
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        {pending ? 'Updating…' : 'Update password'}
      </button>
    </form>
  )
}

export function DataExportButton() {
  return (
    <a
      href="/api/account/export"
      className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-background px-5 text-sm font-semibold transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <Download className="size-4" aria-hidden="true" />
      Download my data (JSON)
    </a>
  )
}

export function DeleteAccountPanel() {
  const [confirm, setConfirm] = useState('')
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const result = await deleteAccountAction({ confirm })
      if (result && !result.ok) setError(result.error)
    })
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-destructive/30 bg-destructive-soft p-5 sm:p-6">
      <h3 className="flex items-center gap-2 font-display text-base font-bold text-destructive">
        <Trash2 className="size-4" aria-hidden="true" />
        Delete my account
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-destructive">
        This permanently removes your profile, cards, preferences, saved offers and notifications. This cannot be undone.
      </p>
      <label htmlFor="delete-confirm" className="mt-4 mb-1.5 block text-sm font-medium">
        Type DELETE to confirm
      </label>
      <input
        id="delete-confirm"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        autoComplete="off"
        className={cn(inputClass, 'max-w-xs border-destructive/40')}
        placeholder="DELETE"
      />
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <div className="mt-4">
        <button
          type="submit"
          disabled={pending || confirm !== 'DELETE'}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-destructive px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
        >
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {pending ? 'Deleting…' : 'Delete account permanently'}
        </button>
      </div>
    </form>
  )
}
