import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { OnboardingWizard } from '@/components/onboarding/onboarding-wizard'
import { requireUser } from '@/lib/auth'
import { getReferenceData } from '@/lib/data/reference'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Set up your profile',
  robots: { index: false, follow: false },
}

export default async function OnboardingPage() {
  const ctx = await requireUser('/onboarding')
  if (ctx.profile?.onboarding_completed) redirect('/dashboard')

  const ref = await getReferenceData()
  const supabase = await createClient()

  const [cardsRes, prefRes, catRes] = await Promise.all([
    supabase.from('user_cards').select('card_product_id').eq('user_id', ctx.user.id),
    supabase
      .from('user_preferences')
      .select('shopping_budget, discount_types, email_notifications')
      .eq('user_id', ctx.user.id)
      .maybeSingle(),
    supabase.from('user_category_preferences').select('category_id').eq('user_id', ctx.user.id),
  ])

  const prefs = prefRes.data as { shopping_budget: number | null; discount_types: string[] | null; email_notifications: boolean | null } | null

  return (
    <div className="page-container py-10">
      <header className="mx-auto mb-8 max-w-3xl">
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Welcome to OffersLanka</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          Set up your offer feed
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Five quick steps. You can change any of this later — nothing is locked in.
        </p>
      </header>

      <OnboardingWizard
        defaults={{
          displayName: ctx.profile?.display_name ?? ctx.user.email?.split('@')[0] ?? '',
          language: ctx.profile?.preferred_language ?? 'en',
          districtId: ctx.profile?.district_id ?? null,
          cityId: ctx.profile?.city_id ?? null,
          cardProductIds: (cardsRes.data ?? []).map((r: { card_product_id: string }) => r.card_product_id),
          categoryIds: (catRes.data ?? []).map((r: { category_id: string }) => r.category_id),
          budget: prefs?.shopping_budget ?? null,
          discountTypes: prefs?.discount_types ?? [],
          emailNotifications: prefs?.email_notifications ?? false,
          pushNotifications: false,
        }}
        banks={ref.banks}
        cards={ref.cards}
        categories={ref.categories}
        districts={ref.districts}
        cities={ref.cities}
      />
    </div>
  )
}
