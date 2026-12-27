'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export type CardActionResult = { ok: true } | { ok: false; error: string }

const idSchema = z.object({ id: z.string().uuid() })

function invalid(): CardActionResult {
  return { ok: false, error: 'Invalid request.' }
}

function revalidateCards() {
  revalidatePath('/my-cards')
  revalidatePath('/dashboard')
  revalidatePath('/', 'layout')
}

export async function addCardAction(input: unknown): Promise<CardActionResult> {
  const parsed = idSchema.safeParse(input)
  if (!parsed.success) return invalid()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Please sign in again.' }

  const { data: product, error: productError } = await supabase
    .from('card_products')
    .select('id')
    .eq('id', parsed.data.id)
    .eq('is_active', true)
    .maybeSingle()
  if (productError || !product) return { ok: false, error: 'That card is not available.' }

  const { error } = await supabase.from('user_cards').insert({ user_id: user.id, card_product_id: parsed.data.id })
  if (error && error.code !== '23505') {
    console.error('[v0] addCard failed:', error.message)
    return { ok: false, error: 'We could not add that card. Please try again.' }
  }
  revalidateCards()
  return { ok: true }
}

export async function removeCardAction(input: unknown): Promise<CardActionResult> {
  const parsed = idSchema.safeParse(input)
  if (!parsed.success) return invalid()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Please sign in again.' }

  const { error } = await supabase.from('user_cards').delete().eq('id', parsed.data.id).eq('user_id', user.id)
  if (error) {
    console.error('[v0] removeCard failed:', error.message)
    return { ok: false, error: 'We could not remove that card. Please try again.' }
  }
  revalidateCards()
  return { ok: true }
}

export async function setPreferredCardAction(input: unknown): Promise<CardActionResult> {
  const parsed = idSchema.safeParse(input)
  if (!parsed.success) return invalid()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Please sign in again.' }

  const { error: resetError } = await supabase.from('user_cards').update({ is_preferred: false }).eq('user_id', user.id)
  if (resetError) {
    console.error('[v0] preferred reset failed:', resetError.message)
    return { ok: false, error: 'We could not update your preferred card.' }
  }
  const { error } = await supabase
    .from('user_cards')
    .update({ is_preferred: true })
    .eq('id', parsed.data.id)
    .eq('user_id', user.id)
  if (error) {
    console.error('[v0] preferred set failed:', error.message)
    return { ok: false, error: 'We could not update your preferred card.' }
  }
  revalidateCards()
  return { ok: true }
}
