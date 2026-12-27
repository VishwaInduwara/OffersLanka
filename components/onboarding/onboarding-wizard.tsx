'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Bell, Check, Loader2, MapPin, Sparkles, UserRound, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { completeOnboardingAction } from '@/app/actions/onboarding'
import { CategoryIcon } from '@/components/category-icon'
import type { Bank, CardProduct, Category, City, District } from '@/types'
import { cn } from '@/lib/utils'

type Props = {
  defaults: {
    displayName: string
    language: 'en' | 'si' | 'ta'
    districtId: string | null
    cityId: string | null
    cardProductIds: string[]
    categoryIds: string[]
    budget: number | null
    discountTypes: string[]
    emailNotifications: boolean
    pushNotifications: boolean
  }
  banks: Bank[]
  cards: CardProduct[]
  categories: Category[]
  districts: District[]
  cities: City[]
}

const STEPS = [
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'cards', label: 'Your cards', icon: Wallet },
  { id: 'location', label: 'Location', icon: MapPin },
  { id: 'preferences', label: 'Interests', icon: Sparkles },
  { id: 'notifications', label: 'Alerts', icon: Bell },
] as const

const DISCOUNT_OPTIONS = [
  { value: 'percentage', label: 'Percentage discounts' },
  { value: 'fixed', label: 'Flat amount off' },
  { value: 'cashback', label: 'Cashback' },
  { value: 'installment', label: 'Installment plans' },
] as const

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground shadow-sm outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20'

export function OnboardingWizard({ defaults, banks, cards, categories, districts, cities }: Props) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)

  const [displayName, setDisplayName] = useState(defaults.displayName)
  const [language, setLanguage] = useState(defaults.language)
  const [cardIds, setCardIds] = useState<string[]>(defaults.cardProductIds)
  const [districtId, setDistrictId] = useState<string | null>(defaults.districtId)
  const [cityId, setCityId] = useState<string | null>(defaults.cityId)
  const [categoryIds, setCategoryIds] = useState<string[]>(defaults.categoryIds)
  const [budget, setBudget] = useState<string>(defaults.budget ? String(defaults.budget) : '')
  const [discountTypes, setDiscountTypes] = useState<string[]>(defaults.discountTypes)
  const [emailNotifications, setEmailNotifications] = useState(defaults.emailNotifications)
  const [pushNotifications, setPushNotifications] = useState(false)
  const [consent, setConsent] = useState(defaults.emailNotifications)
  const [error, setError] = useState<string | null>(null)

  const cardsByBank = useMemo(() => {
    const map = new Map<string, CardProduct[]>()
    for (const card of cards) {
      const list = map.get(card.bank_id) ?? []
      list.push(card)
      map.set(card.bank_id, list)
    }
    return map
  }, [cards])

  const cityOptions = useMemo(
    () => cities.filter((c) => !districtId || c.district_id === districtId),
    [cities, districtId],
  )

  function toggle(list: string[], value: string, setter: (next: string[]) => void) {
    setter(list.includes(value) ? list.filter((v) => v !== value) : [...list, value])
  }

  function next() {
    if (step === 0 && displayName.trim().length < 2) {
      setError('Please tell us your name (at least 2 characters).')
      return
    }
    setError(null)
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  async function finish() {
    setSaving(true)
    setError(null)
    const result = await completeOnboardingAction({
      display_name: displayName.trim(),
      preferred_language: language,
      district_id: districtId,
      city_id: cityId,
      card_product_ids: cardIds,
      category_ids: categoryIds,
      budget: budget.trim() === '' ? null : Number(budget),
      discount_types: discountTypes,
      email_notifications: consent && emailNotifications,
      push_notifications: consent && pushNotifications,
      consent,
    })
    if (!result.ok) {
      setSaving(false)
      setError(result.error)
      return
    }
    toast.success('All set — your dashboard is ready')
    router.push('/dashboard')
    router.refresh()
  }

  const CurrentIcon = STEPS[step].icon

  return (
    <div className="mx-auto max-w-3xl">
      <ol className="flex items-center gap-1.5" aria-label="Onboarding steps">
        {STEPS.map((s, i) => {
          const state = i < step ? 'done' : i === step ? 'current' : 'todo'
          return (
            <li key={s.id} className="flex flex-1 flex-col gap-1.5">
              <span
                className={cn(
                  'h-1.5 rounded-full transition-colors',
                  state === 'done' ? 'bg-savings' : state === 'current' ? 'bg-primary' : 'bg-muted',
                )}
              />
              <span
                className={cn(
                  'hidden text-[11px] font-medium sm:block',
                  state === 'current' ? 'text-foreground' : 'text-muted-foreground',
                )}
                aria-current={state === 'current' ? 'step' : undefined}
              >
                {s.label}
              </span>
            </li>
          )
        })}
      </ol>

      <div className="mt-6 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <CurrentIcon className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Step {step + 1} of {STEPS.length}
            </p>
            <h2 className="font-display text-xl font-bold tracking-tight">{STEPS[step].label}</h2>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="mt-6">
          {step === 0 && (
            <div className="space-y-5">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Let&apos;s set up your profile so recommendations and alerts fit you. Everything here can be changed
                later in Settings.
              </p>
              <div>
                <label htmlFor="ob-name" className="mb-1.5 block text-sm font-medium">
                  Display name
                </label>
                <input id="ob-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={inputClass} maxLength={60} autoComplete="name" />
              </div>
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Preferred language</legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  {(
                    [
                      { value: 'en', label: 'English', sub: 'English' },
                      { value: 'si', label: 'සිංහල', sub: 'Sinhala' },
                      { value: 'ta', label: 'தமிழ்', sub: 'Tamil' },
                    ] as const
                  ).map((opt) => (
                    <label
                      key={opt.value}
                      className={cn(
                        'flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-sm transition-colors',
                        language === opt.value ? 'border-primary bg-accent' : 'border-border hover:bg-muted',
                      )}
                    >
                      <span>
                        <span className="block font-medium">{opt.label}</span>
                        <span className="block text-xs text-muted-foreground">{opt.sub}</span>
                      </span>
                      <input
                        type="radio"
                        name="language"
                        value={opt.value}
                        checked={language === opt.value}
                        onChange={() => setLanguage(opt.value)}
                        className="size-4 accent-[var(--primary)]"
                      />
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          )}

          {step === 1 && (
            <div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Select the cards you hold to unlock personalised eligibility. We never ask for card numbers or CVV.
                <span className="font-medium text-foreground"> {cardIds.length} selected.</span>
              </p>
              <div className="mt-4 max-h-[26rem] space-y-4 overflow-y-auto pr-1">
                {banks.map((bank) => {
                  const bankCards = cardsByBank.get(bank.id) ?? []
                  if (bankCards.length === 0) return null
                  return (
                    <fieldset key={bank.id}>
                      <legend className="mb-2 flex items-center gap-2 text-sm font-semibold">
                        <span
                          className="flex size-6 items-center justify-center rounded-md text-[9px] font-bold text-white"
                          style={{ backgroundColor: bank.accent_color ?? undefined }}
                          aria-hidden="true"
                        >
                          {bank.short_name.slice(0, 3).toUpperCase()}
                        </span>
                        {bank.name}
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {bankCards.map((card) => {
                          const active = cardIds.includes(card.id)
                          return (
                            <button
                              key={card.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggle(cardIds, card.id, setCardIds)}
                              className={cn(
                                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted',
                              )}
                            >
                              {active && <Check className="size-3" aria-hidden="true" />}
                              {card.name}
                            </button>
                          )
                        })}
                      </div>
                    </fieldset>
                  )
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <p className="text-sm leading-relaxed text-muted-foreground">
                We use your district and city to show offers with branches near you. This is optional — skip it and
                we&apos;ll show island-wide and online offers.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ob-district" className="mb-1.5 block text-sm font-medium">
                    District
                  </label>
                  <select
                    id="ob-district"
                    value={districtId ?? ''}
                    onChange={(e) => {
                      setDistrictId(e.target.value || null)
                      setCityId(null)
                    }}
                    className={inputClass}
                  >
                    <option value="">No district selected</option>
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ob-city" className="mb-1.5 block text-sm font-medium">
                    City
                  </label>
                  <select
                    id="ob-city"
                    value={cityId ?? ''}
                    onChange={(e) => setCityId(e.target.value || null)}
                    disabled={!districtId}
                    className={cn(inputClass, !districtId && 'opacity-60')}
                  >
                    <option value="">{districtId ? 'All cities in district' : 'Select a district first'}</option>
                    {cityOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-medium">Which categories do you shop the most?</h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const active = categoryIds.includes(cat.id)
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggle(categoryIds, cat.id, setCategoryIds)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                          active ? 'border-primary bg-accent text-accent-foreground' : 'border-border bg-card hover:bg-muted',
                        )}
                      >
                        <CategoryIcon name={cat.icon} className="size-3.5" />
                        {cat.name}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="ob-budget" className="mb-1.5 block text-sm font-medium">
                  Typical monthly card spend (optional)
                </label>
                <div className="relative max-w-xs">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-muted-foreground">
                    Rs.
                  </span>
                  <input
                    id="ob-budget"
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
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Used to filter out offers with a minimum spend above your budget.
                </p>
              </div>

              <fieldset>
                <legend className="text-sm font-medium">Which offer types interest you?</legend>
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
                          onChange={() => toggle(discountTypes, opt.value, setDiscountTypes)}
                          className="size-4 accent-[var(--primary)]"
                        />
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Choose how we may contact you. We only send alerts you ask for — like saved offers expiring soon or new
                offers matching your cards.
              </p>

              <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border p-4">
                <span>
                  <span className="block text-sm font-medium">Email alerts</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                    Expiry reminders and weekly matches from your saved cards and categories.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={emailNotifications}
                  onChange={(e) => setEmailNotifications(e.target.checked)}
                  className="mt-0.5 size-4 accent-[var(--primary)]"
                />
              </label>

              <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border p-4">
                <span>
                  <span className="block text-sm font-medium">Browser notifications</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                    Requires permission from your browser. You can enable it later in Settings.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={pushNotifications}
                  onChange={(e) => setPushNotifications(e.target.checked)}
                  className="mt-0.5 size-4 accent-[var(--primary)]"
                />
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-muted/40 p-4">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 size-4 accent-[var(--primary)]"
                />
                <span className="text-sm leading-relaxed">
                  I consent to receiving offer notifications. I can change this at any time in Settings.
                </span>
              </label>
            </div>
          )}
        </div>

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-border pt-5">
          <button
            type="button"
            onClick={() => (step === 0 ? router.push('/dashboard') : setStep((s) => s - 1))}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-border px-4 text-sm font-semibold transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {step === 0 ? 'Skip for now' : 'Back'}
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={next}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              Continue
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={finish}
              disabled={saving}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-70"
            >
              {saving && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {saving ? 'Saving…' : 'Finish setup'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
