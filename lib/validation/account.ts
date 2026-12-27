import { z } from 'zod'
import { DISCOUNT_TYPE_VALUES } from './onboarding'
import { passwordField } from './auth'

const uuidOrNull = z
  .union([z.string().uuid(), z.literal(''), z.null()])
  .transform((v) => (v === '' || v === null ? null : v))

export const profileSchema = z.object({
  display_name: z.string().trim().min(2, 'Display name must be at least 2 characters').max(60, 'Display name is too long'),
  preferred_language: z.enum(['en', 'si', 'ta']),
  district_id: uuidOrNull,
  city_id: uuidOrNull,
})

export const preferencesSchema = z.object({
  shopping_budget: z.union([z.number().min(0).max(100_000_000), z.null()]),
  discount_types: z.array(z.enum(DISCOUNT_TYPE_VALUES)).max(4),
  email_enabled: z.boolean(),
  push_enabled: z.boolean(),
  frequency: z.enum(['instant', 'daily', 'weekly']),
  quiet_hours_start: z
    .union([z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM'), z.literal(''), z.null()])
    .transform((v) => (v === '' || v === null ? null : v)),
  quiet_hours_end: z
    .union([z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM'), z.literal(''), z.null()])
    .transform((v) => (v === '' || v === null ? null : v)),
  consent: z.boolean(),
})

export const passwordChangeSchema = z.object({
  password: passwordField,
})

export type ProfileInput = z.infer<typeof profileSchema>
export type PreferencesInput = z.infer<typeof preferencesSchema>

export type AccountActionResult = { ok: true; message?: string } | { ok: false; error: string; fieldErrors?: Record<string, string> }

export function firstFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form')
    if (!out[key]) out[key] = issue.message
  }
  return out
}
