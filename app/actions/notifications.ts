'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const idSchema = z.object({ id: z.string().uuid() })
export type NotificationActionResult = { ok: true } | { ok: false; error: string }

function revalidateNotifications() {
  revalidatePath('/notifications')
  revalidatePath('/dashboard')
  revalidatePath('/', 'layout')
}

export async function markNotificationReadAction(input: unknown): Promise<NotificationActionResult> {
  const parsed = idSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Invalid notification.' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Please sign in again.' }

  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', parsed.data.id)
    .eq('user_id', user.id)
    .is('read_at', null)
  if (error) {
    console.error('[v0] markNotificationRead failed:', error.message)
    return { ok: false, error: 'We could not update that notification.' }
  }
  revalidateNotifications()
  return { ok: true }
}

export async function markAllNotificationsReadAction(): Promise<NotificationActionResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Please sign in again.' }

  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', user.id)
    .is('read_at', null)
  if (error) {
    console.error('[v0] markAllNotificationsRead failed:', error.message)
    return { ok: false, error: 'We could not update your notifications.' }
  }
  revalidateNotifications()
  return { ok: true }
}

export async function deleteNotificationAction(input: unknown): Promise<NotificationActionResult> {
  const parsed = idSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Invalid notification.' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Please sign in again.' }

  const { error } = await supabase.from('notifications').delete().eq('id', parsed.data.id).eq('user_id', user.id)
  if (error) {
    console.error('[v0] deleteNotification failed:', error.message)
    return { ok: false, error: 'We could not delete that notification.' }
  }
  revalidateNotifications()
  return { ok: true }
}
