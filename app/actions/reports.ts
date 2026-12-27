'use server'

import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const reportSchema = z.object({
  offer_id: z.string().uuid(),
  reason: z.enum(['expired', 'changed', 'incorrect', 'broken_link', 'other']),
  details: z.string().trim().max(500, 'Keep details under 500 characters').optional().default(''),
})

export type ReportResult = { ok: true } | { ok: false; error: string }

export async function reportOfferAction(input: unknown): Promise<ReportResult> {
  const parsed = reportSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please choose a reason.' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { error } = await supabase.from('offer_reports').insert({
    offer_id: parsed.data.offer_id,
    user_id: user?.id ?? null,
    reason: parsed.data.reason,
    details: parsed.data.details || null,
  })

  if (error) {
    console.error('[v0] offer_reports insert failed:', error.message)
    return { ok: false, error: 'We could not send your report right now. Please try again.' }
  }
  return { ok: true }
}
