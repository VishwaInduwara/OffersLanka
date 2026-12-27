import type { Metadata } from 'next'
import { ProfileForm } from '@/components/account/profile-form'
import { requireUser } from '@/lib/auth'
import { getReferenceData } from '@/lib/data/reference'
import { formatDate } from '@/lib/format'

export const metadata: Metadata = {
  title: 'Profile',
  robots: { index: false, follow: false },
}

export default async function ProfilePage() {
  const ctx = await requireUser('/profile')
  const ref = await getReferenceData()
  const profile = ctx.profile

  return (
    <div>
      <header className="max-w-2xl">
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Profile</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Your name, language and home location. These shape how offers are recommended to you.
        </p>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_16rem]">
        <ProfileForm
          email={ctx.user.email ?? ''}
          defaults={{
            displayName: profile?.display_name ?? ctx.user.email?.split('@')[0] ?? '',
            language: profile?.preferred_language ?? 'en',
            districtId: profile?.district_id ?? null,
            cityId: profile?.city_id ?? null,
          }}
          districts={ref.districts}
          cities={ref.cities}
        />

        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-display text-base font-bold">Account</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Member since</dt>
                <dd className="font-medium">{formatDate(ctx.user.created_at)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Onboarding</dt>
                <dd className="font-medium">{profile?.onboarding_completed ? 'Completed' : 'Not finished yet'}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Roles</dt>
                <dd className="font-medium">{ctx.roles.length > 0 ? ctx.roles.join(', ') : 'Member'}</dd>
              </div>
            </dl>
          </div>
          <p className="rounded-2xl border border-border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
            OffersLanka never asks for card numbers, CVVs, PINs or online banking passwords. Report anything that does.
          </p>
        </aside>
      </div>
    </div>
  )
}
