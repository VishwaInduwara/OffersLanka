'use server'

import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Tell us your name').max(80),
  email: z
    .string()
    .trim()
    .max(254)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email address'),
  subject: z.string().trim().min(3, 'Add a subject').max(120),
  message: z.string().trim().min(10, 'Write at least 10 characters').max(2000, 'Keep messages under 2000 characters'),
  website: z.string().max(200).optional().default(''),
})

export type ContactResult = { ok: true; message: string } | { ok: false; error: string; fieldErrors?: Record<string, string> }

export async function sendContactMessageAction(input: unknown): Promise<ContactResult> {
  const parsed = contactSchema.safeParse(input)
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form')
      if (!fieldErrors[key]) fieldErrors[key] = issue.message
    }
    return { ok: false, error: 'Please check the highlighted fields.', fieldErrors }
  }
  if (parsed.data.website) {
    return { ok: true, message: 'Thanks — your message has been received.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.from('contact_messages').insert({
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    subject: parsed.data.subject,
    message: parsed.data.message,
  })
  if (error) {
    console.error('[v0] contact_messages insert failed:', error.message)
    return { ok: false, error: 'We could not send your message right now. Please try again shortly.' }
  }
  return { ok: true, message: 'Thanks — your message has been received. We usually reply within two working days.' }
}
