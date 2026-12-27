'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { LANGUAGE_COOKIE, LANGUAGE_COOKIE_MAX_AGE, isLocale, type Locale } from './config'

export type SetLanguageResult = { ok: true; locale: Locale } | { ok: false; error: string }

/**
 * Persists the visitor's language choice in the locale cookie.
 * The value is validated against the supported locale allowlist before it is written.
 */
export async function setLanguageAction(nextLocale: unknown): Promise<SetLanguageResult> {
  if (!isLocale(nextLocale)) {
    return { ok: false, error: 'Unsupported language.' }
  }

  const cookieStore = await cookies()
  cookieStore.set(LANGUAGE_COOKIE, nextLocale, {
    path: '/',
    maxAge: LANGUAGE_COOKIE_MAX_AGE,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
  })

  revalidatePath('/', 'layout')
  return { ok: true, locale: nextLocale }
}
