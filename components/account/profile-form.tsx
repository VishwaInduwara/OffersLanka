'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'
import { updateProfileAction } from '@/app/actions/profile'
import type { City, District } from '@/types'
import { cn } from '@/lib/utils'

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground shadow-sm outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20'

export function ProfileForm({
  email,
  defaults,
  districts,
  cities,
}: {
  email: string
  defaults: { displayName: string; language: 'en' | 'si' | 'ta'; districtId: string | null; cityId: string | null }
  districts: District[]
  cities: City[]
}) {
  const router = useRouter()
  const [displayName, setDisplayName] = useState(defaults.displayName)
  const [language, setLanguage] = useState(defaults.language)
  const [districtId, setDistrictId] = useState<string | null>(defaults.districtId)
  const [cityId, setCityId] = useState<string | null>(defaults.cityId)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()

  const cityOptions = useMemo(() => cities.filter((c) => !districtId || c.district_id === districtId), [cities, districtId])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const result = await updateProfileAction({
        display_name: displayName,
        preferred_language: language,
        district_id: districtId,
        city_id: cityId,
      })
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
        return
      }
      setErrors({})
      toast.success(result.message ?? 'Profile updated')
      router.refresh()
    })
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6" noValidate>
      <div>
        <label htmlFor="profile-email" className="mb-1.5 block text-sm font-medium">
          Email address
        </label>
        <input id="profile-email" value={email} readOnly disabled className={cn(inputClass, 'bg-muted text-muted-foreground')} />
        <p className="mt-1.5 text-xs text-muted-foreground">Your sign-in email cannot be changed here.</p>
      </div>

      <div>
        <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium">
          Display name
        </label>
        <input
          id="profile-name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={60}
          aria-invalid={Boolean(errors.display_name)}
          aria-describedby={errors.display_name ? 'profile-name-error' : undefined}
          className={inputClass}
        />
        {errors.display_name && (
          <p id="profile-name-error" className="mt-1.5 text-xs font-medium text-destructive">
            {errors.display_name}
          </p>
        )}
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
                name="profile-language"
                value={opt.value}
                checked={language === opt.value}
                onChange={() => setLanguage(opt.value)}
                className="size-4 accent-[var(--primary)]"
              />
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-district" className="mb-1.5 block text-sm font-medium">
            District
          </label>
          <select
            id="profile-district"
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
          <label htmlFor="profile-city" className="mb-1.5 block text-sm font-medium">
            City
          </label>
          <select
            id="profile-city"
            value={cityId ?? ''}
            onChange={(e) => setCityId(e.target.value || null)}
            disabled={!districtId}
            aria-invalid={Boolean(errors.city_id)}
            aria-describedby={errors.city_id ? 'profile-city-error' : undefined}
            className={cn(inputClass, !districtId && 'opacity-60')}
          >
            <option value="">{districtId ? 'All cities in district' : 'Select a district first'}</option>
            {cityOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {errors.city_id && (
            <p id="profile-city-error" className="mt-1.5 text-xs font-medium text-destructive">
              {errors.city_id}
            </p>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-70"
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />}
        {pending ? 'Saving…' : 'Save profile'}
      </button>
    </form>
  )
}
