'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const submissionSchema = z.object({
  merchant_id: z.string().uuid('Choose the merchant you represent'),
  title: z.string().trim().min(5, 'Give your promotion a clear title (5+ characters)').max(140),
  description: z.string().trim().min(20, 'Describe the offer in at least 20 characters').max(800),
  discount_summary: z.string().trim().min(3, 'Summarise the discount, e.g. "15% off up to Rs. 5,000"').max(160),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  min_spend: z.union([z.number().min(0).max(10_000_000), z.null()]),
  promo_code: z.string().trim().max(40).nullable(),
})

export type MerchantSubmitResult = { ok: true; message: string } | { ok: false; error: string; fieldErrors?: Record<string, string> }

export async function submitMerchantOfferAction(input: unknown): Promise<MerchantSubmitResult> {
  const parsed = submissionSchema.safeParse(input)
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form')
      if (!fieldErrors[key]) fieldErrors[key] = issue.message
    }
    return { ok: false, error: 'Please check the highlighted fields.', fieldErrors }
  }
  const data = parsed.data
  if (data.end_date < data.start_date) return { ok: false, error: 'End date must be on or after the start date.' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Please sign in to submit an offer.' }

  const { error } = await supabase.from('merchant_submissions').insert({
    user_id: user.id,
    merchant_id: data.merchant_id,
    title: data.title,
    description: data.description,
    payload: {
      discount_summary: data.discount_summary,
      start_date: data.start_date,
      end_date: data.end_date,
      min_spend: data.min_spend,
      promo_code: data.promo_code,
    },
  })
  if (error) {
    console.error('[v0] merchant_submissions insert failed:', error.message)
    return { ok: false, error: 'We could not submit your offer right now. Please try again.' }
  }

  await supabase.from('audit_logs').insert({
    actor_id: user.id,
    action: 'merchant_submission.create',
    entity_type: 'merchant_submission',
    entity_id: data.merchant_id,
    details: { title: data.title },
  }).then(() => undefined, () => undefined)

  revalidatePath('/merchant')
  return { ok: true, message: 'Submitted for review — our team will verify the offer before it goes live.' }
}
