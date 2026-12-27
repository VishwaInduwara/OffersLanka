import { z } from 'zod'

export const DISCOUNT_TYPE_VALUES = ['percentage', 'fixed', 'cashback', 'installment'] as const

export const onboardingSchema = z.object({
  display_name: z.string().trim().min(2, 'Display name must be at least 2 characters').max(60),
  preferred_language: z.enum(['en', 'si', 'ta']),
  district_id: z.string().uuid().nullable(),
  city_id: z.string().uuid().nullable(),
  card_product_ids: z.array(z.string().uuid()).max(40),
  category_ids: z.array(z.string().uuid()).max(40),
  budget: z.number().min(0).max(100_000_000).nullable(),
  discount_types: z.array(z.enum(DISCOUNT_TYPE_VALUES)).max(4),
  email_notifications: z.boolean(),
  push_notifications: z.boolean(),
  consent: z.boolean(),
})

export type OnboardingInput = z.infer<typeof onboardingSchema>

export type OnboardingResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> }
