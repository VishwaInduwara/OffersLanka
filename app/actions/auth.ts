'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { BRAND } from '@/lib/brand'
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  safeNextPath,
  zodFieldErrors,
  type AuthFormState,
} from '@/lib/validation/auth'

async function requestOrigin(): Promise<string> {
  const store = await headers()
  return store.get('origin') ?? process.env.NEXT_PUBLIC_SITE_URL ?? BRAND.url
}

async function authCallbackUrl(nextPath?: string): Promise<string> {
  const origin = await requestOrigin()
  const base = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${origin}/auth/callback`
  if (!nextPath) return base
  const sep = base.includes('?') ? '&' : '?'
  return `${base}${sep}next=${encodeURIComponent(nextPath)}`
}

export async function signInAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse({
    email: String(formData.get('email') ?? ''),
    password: String(formData.get('password') ?? ''),
  })
  if (!parsed.success) return { status: 'error', fieldErrors: zodFieldErrors(parsed.error) }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
  })

  if (error) {
    // Log the provider detail server-side; only return messages the user can act on.
    console.error('[v0] signIn error:', error.status, error.code, error.message)
    const msg = error.message.toLowerCase()
    if (msg.includes('not confirmed')) {
      return { status: 'error', message: 'Please confirm your email address using the link we sent you, then sign in.' }
    }
    if (error.status === 429 || msg.includes('rate limit') || msg.includes('too many')) {
      return { status: 'error', message: 'Too many sign-in attempts. Please wait a moment and try again.' }
    }
    return { status: 'error', message: 'Invalid email or password.' }
  }

  const next = safeNextPath(String(formData.get('next') ?? ''))
  redirect(next ?? '/dashboard')
}

export async function signUpAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse({
    display_name: String(formData.get('display_name') ?? ''),
    email: String(formData.get('email') ?? ''),
    password: String(formData.get('password') ?? ''),
  })
  if (!parsed.success) return { status: 'error', fieldErrors: zodFieldErrors(parsed.error) }

  const emailRedirectTo = await authCallbackUrl('/onboarding')
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
    options: {
      emailRedirectTo,
      data: { display_name: parsed.data.display_name },
    },
  })

  if (error) {
    console.error('[v0] signUp error:', error.status, error.code, error.message)
    const msg = error.message.toLowerCase()
    if (msg.includes('already registered') || msg.includes('already exists')) {
      // Do not reveal account existence; the confirmation screen is shown either way.
      return { status: 'success', message: 'check-email' }
    }
    if (msg.includes('password')) {
      return { status: 'error', message: 'That password is too weak. Use at least 8 characters with a mix of letters and numbers.' }
    }
    if (error.status === 429 || msg.includes('rate limit') || msg.includes('too many')) {
      return { status: 'error', message: 'Too many sign-up attempts. Please wait a while and try again.' }
    }
    if (msg.includes('email')) {
      return { status: 'error', message: 'We could not send a confirmation to that email address. Check the address and try again.' }
    }
    return { status: 'error', message: 'We could not create your account right now. Please try again shortly.' }
  }

  // If email confirmation is disabled the user already has a session.
  if (data.session) redirect('/onboarding')
  return { status: 'success', message: 'check-email' }
}

export async function forgotPasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse({ email: String(formData.get('email') ?? '') })
  if (!parsed.success) return { status: 'error', fieldErrors: zodFieldErrors(parsed.error) }

  const redirectTo = await authCallbackUrl('/reset-password')
  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email.toLowerCase(), { redirectTo })
  if (error) console.error('[v0] resetPassword error:', error.status, error.code, error.message)

  // Always report the same outcome so the form cannot be used to probe for accounts.
  return { status: 'success', message: 'reset-sent' }
}

export async function resetPasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({ password: String(formData.get('password') ?? '') })
  if (!parsed.success) return { status: 'error', fieldErrors: zodFieldErrors(parsed.error) }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { status: 'error', message: 'Your reset link has expired or was already used. Request a new one.' }
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) {
    console.error('[v0] updateUser password error:', error.status, error.code, error.message)
    const msg = error.message.toLowerCase()
    if (msg.includes('should be different') || msg.includes('same password')) {
      return { status: 'error', message: 'Choose a password you have not used before.' }
    }
    if (msg.includes('weak') || msg.includes('password')) {
      return { status: 'error', message: 'That password is too weak. Use at least 8 characters with a mix of letters and numbers.' }
    }
    return { status: 'error', message: 'We could not update your password right now. Please try again.' }
  }

  redirect('/dashboard')
}

export async function signOutAction() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/')
}
