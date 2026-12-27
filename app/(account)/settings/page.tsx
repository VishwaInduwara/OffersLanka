import type { Metadata } from 'next'
import Link from 'next/link'
import { Palette } from 'lucide-react'
import {
  DataExportButton,
  DeleteAccountPanel,
  PasswordForm,
  PreferencesForm,
} from '@/components/account/settings-forms'
import { ThemeToggle } from '@/components/theme-toggle'
import { requireUser } from '@/lib/auth'
import { getNotificationPreferences, getUserPreferences } from '@/lib/data/account'

export const metadata: Metadata = {
  title: 'Settings',
  robots: { index: false, follow: false },
}

export default async function SettingsPage() {
  const ctx = await requireUser('/settings')
  const [prefs, notifPrefs] = await Promise.all([getUserPreferences(ctx.user.id), getNotificationPreferences(ctx.user.id)])

  return (
    <div className="max-w-3xl">
      <header>
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Settings</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Control your preferences, notifications, appearance and account security.
        </p>
      </header>

      <section className="mt-8" aria-labelledby="prefs-heading">
        <h2 id="prefs-heading" className="mb-3 font-display text-xl font-bold">
          Offer preferences & notifications
        </h2>
        <PreferencesForm
          defaults={{
            budget: prefs?.shopping_budget ?? null,
            discountTypes: prefs?.discount_types ?? [],
            emailEnabled: notifPrefs?.email_enabled ?? prefs?.email_notifications ?? false,
            pushEnabled: notifPrefs?.push_enabled ?? prefs?.push_notifications ?? false,
            frequency: (notifPrefs?.frequency ?? prefs?.notification_frequency ?? 'weekly') as 'instant' | 'daily' | 'weekly',
            quietStart: (notifPrefs?.quiet_hours_start ?? prefs?.quiet_hours_start ?? '').slice(0, 5),
            quietEnd: (notifPrefs?.quiet_hours_end ?? prefs?.quiet_hours_end ?? '').slice(0, 5),
            consent: Boolean(notifPrefs?.consent_at ?? prefs?.consent_at),
          }}
        />
      </section>

      <section className="mt-10" aria-labelledby="appearance-heading">
        <h2 id="appearance-heading" className="mb-3 font-display text-xl font-bold">
          Appearance
        </h2>
        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Palette className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold">Colour theme</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Follow your system setting, or lock the app to light or dark. Saved on this device.
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Language is set in your{' '}
          <Link href="/profile" className="font-medium text-primary hover:underline">
            profile
          </Link>
          .
        </p>
      </section>

      <section className="mt-10" aria-labelledby="security-heading">
        <h2 id="security-heading" className="mb-3 font-display text-xl font-bold">
          Security
        </h2>
        <PasswordForm />
      </section>

      <section className="mt-10" aria-labelledby="data-heading">
        <h2 id="data-heading" className="mb-3 font-display text-xl font-bold">
          Your data
        </h2>
        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Download a copy of your profile, cards, preferences, saved offers and notifications as JSON.
          </p>
          <DataExportButton />
        </div>
      </section>

      <section className="mt-10" aria-labelledby="danger-heading">
        <h2 id="danger-heading" className="mb-3 font-display text-xl font-bold text-destructive">
          Danger zone
        </h2>
        <DeleteAccountPanel />
      </section>
    </div>
  )
}
