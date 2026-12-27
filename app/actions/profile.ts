'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { LANGUAGE_COOKIE, LANGUAGE_COOKIE_MAX_AGE } from '@/lib/i18n/config'
import {
  firstFieldErrors,
  passwordChangeSchema,
  preferencesSchema,
  profileSchema,
  type AccountActionResult,
} from '@/lib/validation/account'

export async function updateProfileAction(input: unknown): Promise<AccountActionResult> {
  const parsed = profileSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Please check the highlighted fields.', fieldErrors: firstFieldErrors(parsed.error) }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Please sign in again.' }

  const data = parsed.data

  // If both a district and city are chosen, the city must belong to that district.
  if (data.city_id && data.district_id) {
    const { data: city } = await supabase.from('cities').select('district_id').eq('id', data.city_id).maybeSingle()
    if (!city || city.district_id !== data.district_id) {
      return { ok: false, error: 'The selected city does not belong to that district.', fieldErrors: { city_id: 'Choose a city in the selected district.' } }
    }
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      display_name: data.display_name,
      preferred_language: data.preferred_language,
      district_id: data.district_id,
      city_id: data.city_id,
    })
    .eq('id', user.id)

  if (error) {
    console.error('[v0] updateProfile failed:', error.message)
    return { ok: false, error: 'We could not save your profile. Please try again.' }
  }

  const cookieStore = await cookies()
  cookieStore.set(LANGUAGE_COOKIE, data.preferred_language, {
    path: '/',
    maxAge: LANGUAGE_COOKIE_MAX_AGE,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
  })

  revalidatePath('/profile')
  revalidatePath('/', 'layout')
  return { ok: true, message: 'Profile updated' }
}

export async function updatePreferencesAction(input: unknown): Promise<AccountActionResult> {
  const parsed = preferencesSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Please check the highlighted fields.', fieldErrors: firstFieldErrors(parsed.error) }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Please sign in again.' }

  const data = parsed.data
  const now = new Date().toISOString()
  const consentAt = data.consent ? now : null
  const emailEnabled = data.consent && data.email_enabled
  const pushEnabled = data.consent && data.push_enabled

  const { error: prefError } = await supabase.from('user_preferences').upsert(
    {
      user_id: user.id,
      shopping_budget: data.shopping_budget,
      discount_types: data.discount_types,
      email_notifications: emailEnabled,
      push_notifications: pushEnabled,
      notification_frequency: data.frequency,
      quiet_hours_start: data.quiet_hours_start,
      quiet_hours_end: data.quiet_hours_end,
      ...(data.consent ? { consent_at: now } : {}),
      updated_at: now,
    },
    { onConflict: 'user_id' },
  )
  if (prefError) {
    console.error('[v0] updatePreferences failed:', prefError.message)
    return { ok: false, error: 'We could not save your preferences. Please try again.' }
  }

  const { error: notifError } = await supabase.from('notification_preferences').upsert(
    {
      user_id: user.id,
      email_enabled: emailEnabled,
      push_enabled: pushEnabled,
      frequency: data.frequency,
      quiet_hours_start: data.quiet_hours_start,
      quiet_hours_end: data.quiet_hours_end,
      consent_at: consentAt,
      updated_at: now,
    },
    { onConflict: 'user_id' },
  )
  if (notifError) {
    console.error('[v0] notification prefs failed:', notifError.message)
    return { ok: false, error: 'We could not save your notification settings. Please try again.' }
  }

  revalidatePath('/settings')
  revalidatePath('/dashboard')
  return { ok: true, message: 'Preferences saved' }
}

export async function changePasswordAction(input: unknown): Promise<AccountActionResult> {
  const parsed = passwordChangeSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Please check the highlighted fields.', fieldErrors: firstFieldErrors(parsed.error) }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Please sign in again.' }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) {
    console.error('[v0] changePassword failed:', error.status, error.code, error.message)
    const msg = error.message.toLowerCase()
    if (msg.includes('different') || msg.includes('same')) return { ok: false, error: 'Choose a password you have not used before.' }
    if (msg.includes('weak') || msg.includes('password')) return { ok: false, error: 'That password is too weak. Use at least 8 characters with a mix of letters and numbers.' }
    return { ok: false, error: 'We could not update your password. Please try again.' }
  }
  return { ok: true, message: 'Password changed' }
}

export async function deleteAccountAction(input: unknown): Promise<AccountActionResult> {
  const parsed = zConfirm.safeParse(input)
  if (!parsed.success || parsed.data.confirm !== 'DELETE') {
    return { ok: false, error: 'Type DELETE to confirm account deletion.' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Please sign in again.' }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!serviceKey || !url) {
    return { ok: false, error: 'Account deletion is not configured for this environment.' }
  }

  const admin = createSupabaseAdmin(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })
  const { error } = await admin.auth.admin.deleteUser(user.id)
  if (error) {
    console.error('[v0] deleteUser failed:', error.message)
    return { ok: false, error: 'We could not delete your account right now. Please contact support.' }
  }

  await supabase.auth.signOut()
  redirect('/?deleted=1')
}

const zConfirm = z.object({ confirm: z.string() })
