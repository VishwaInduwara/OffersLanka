'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { LANGUAGE_COOKIE, LANGUAGE_COOKIE_MAX_AGE } from '@/lib/i18n/config'
import { onboardingSchema, type OnboardingResult } from '@/lib/validation/onboarding'

export async function completeOnboardingAction(input: unknown): Promise<OnboardingResult> {
  const parsed = onboardingSchema.safeParse(input)
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form')
      if (!fieldErrors[key]) fieldErrors[key] = issue.message
    }
    return { ok: false, error: 'Please check the highlighted fields.', fieldErrors }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Your session expired. Please sign in again.' }

  const data = parsed.data

  const profileUpdate = await supabase
    .from('profiles')
    .update({
      display_name: data.display_name,
      preferred_language: data.preferred_language,
      district_id: data.district_id,
      city_id: data.city_id,
      onboarding_completed: true,
    })
    .eq('id', user.id)

  if (profileUpdate.error) {
    console.error('[v0] onboarding profile update failed:', profileUpdate.error.message)
    return { ok: false, error: 'We could not save your profile. Please try again.' }
  }

  // Replace card selections: delete the old picks, then insert the new ones.
  const { error: cardDeleteError } = await supabase.from('user_cards').delete().eq('user_id', user.id)
  if (cardDeleteError) {
    console.error('[v0] onboarding card reset failed:', cardDeleteError.message)
    return { ok: false, error: 'We could not save your cards. Please try again.' }
  }
  if (data.card_product_ids.length > 0) {
    const { error } = await supabase
      .from('user_cards')
      .insert(data.card_product_ids.map((id) => ({ user_id: user.id, card_product_id: id })))
    if (error) {
      console.error('[v0] onboarding card insert failed:', error.message)
      return { ok: false, error: 'We could not save your cards. Please try again.' }
    }
  }

  const { error: prefError } = await supabase.from('user_preferences').upsert(
    {
      user_id: user.id,
      shopping_budget: data.budget,
      discount_types: data.discount_types,
      preferred_radius_km: 25,
      email_notifications: data.email_notifications,
      push_notifications: data.push_notifications,
      consent_at: data.consent ? new Date().toISOString() : null,
    },
    { onConflict: 'user_id' },
  )
  if (prefError) {
    console.error('[v0] onboarding preferences failed:', prefError.message)
    return { ok: false, error: 'We could not save your preferences. Please try again.' }
  }

  const { error: catDeleteError } = await supabase.from('user_category_preferences').delete().eq('user_id', user.id)
  if (catDeleteError) {
    console.error('[v0] onboarding category reset failed:', catDeleteError.message)
    return { ok: false, error: 'We could not save your interests. Please try again.' }
  }
  if (data.category_ids.length > 0) {
    const { error } = await supabase
      .from('user_category_preferences')
      .insert(data.category_ids.map((id) => ({ user_id: user.id, category_id: id })))
    if (error) {
      console.error('[v0] onboarding categories failed:', error.message)
      return { ok: false, error: 'We could not save your interests. Please try again.' }
    }
  }

  const { error: notifError } = await supabase.from('notification_preferences').upsert(
    {
      user_id: user.id,
      email_enabled: data.email_notifications,
      push_enabled: data.push_notifications,
      frequency: 'weekly',
      consent_at: data.consent ? new Date().toISOString() : null,
    },
    { onConflict: 'user_id' },
  )
  if (notifError) {
    console.error('[v0] onboarding notification prefs failed:', notifError.message)
  }

  const cookieStore = await cookies()
  cookieStore.set(LANGUAGE_COOKIE, data.preferred_language, {
    path: '/',
    maxAge: LANGUAGE_COOKIE_MAX_AGE,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
  })

  revalidatePath('/', 'layout')
  return { ok: true }
}
