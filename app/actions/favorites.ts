'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type ToggleFavoriteResult = { ok: true; saved: boolean } | { ok: false; error: 'unauthenticated' | 'failed' }

export async function toggleFavoriteAction(offerId: string): Promise<ToggleFavoriteResult> {
  if (!/^[0-9a-f-]{36}$/i.test(offerId)) return { ok: false, error: 'failed' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'unauthenticated' }

  const { data, error } = await supabase.rpc('toggle_favorite', { p_offer_id: offerId })
  if (error) {
    console.error('[v0] toggle_favorite failed:', error.message)
    return { ok: false, error: 'failed' }
  }

  revalidatePath('/saved')
  revalidatePath('/dashboard')
  return { ok: true, saved: Boolean(data) }
}
