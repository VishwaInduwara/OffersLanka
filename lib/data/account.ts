import { createClient } from '@/lib/supabase/server'
import { hideDemoData } from './demo'
import type { NotificationRow, UserCardRow } from '@/types'

export async function getUserCards(userId: string): Promise<UserCardRow[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('user_cards')
    .select(
      'id, is_preferred, created_at, card_product:card_products(id, name, kind, network, tier, bank:banks(id, name, short_name, slug, accent_color))',
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
  return ((data ?? []) as unknown as UserCardRow[]).filter((row) => row.card_product)
}

export async function getNotifications(userId: string, limit = 50): Promise<NotificationRow[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('notifications')
    .select('id, type, title, body, link, read_at, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)
  return (data ?? []) as NotificationRow[]
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  const supabase = await createClient()
  const { count } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .is('read_at', null)
  return count ?? 0
}

export type SavedFavorite = {
  offer_id: string
  created_at: string
  offer: {
    id: string
    slug: string
    title: string
    start_date: string
    end_date: string
    online_only: boolean
    discount_type: string
    discount_percent: number | null
    fixed_amount: number | null
    cashback_amount: number | null
    max_discount: number | null
    min_purchase: number
    status: string
    merchant: { name: string; slug: string } | null
    bank: { name: string; short_name: string; accent_color: string | null } | null
  } | null
}

export async function getSavedFavorites(userId: string): Promise<SavedFavorite[]> {
  const supabase = await createClient()
  const hideDemo = await hideDemoData()
  const { data } = await supabase
    .from('favorites')
    .select(
      `offer_id, created_at,
       offer:offers(id, slug, title, start_date, end_date, online_only, discount_type, discount_percent, fixed_amount, cashback_amount, max_discount, min_purchase, status, is_demo,
         merchant:merchants(name, slug), bank:banks(name, short_name, accent_color))`,
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  return ((data ?? []) as unknown as Array<SavedFavorite & { offer: { is_demo?: boolean } | null }>).filter(
    (row) => row.offer && (!hideDemo || !row.offer.is_demo),
  )
}

export type UserPreferencesRow = {
  shopping_budget: number | null
  preferred_radius_km: number | null
  discount_types: string[]
  email_notifications: boolean
  push_notifications: boolean
  notification_frequency: string
  quiet_hours_start: string | null
  quiet_hours_end: string | null
  consent_at: string | null
}

export async function getUserPreferences(userId: string): Promise<UserPreferencesRow | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('user_preferences')
    .select(
      'shopping_budget, preferred_radius_km, discount_types, email_notifications, push_notifications, notification_frequency, quiet_hours_start, quiet_hours_end, consent_at',
    )
    .eq('user_id', userId)
    .maybeSingle()
  return (data as UserPreferencesRow | null) ?? null
}

export async function getNotificationPreferences(userId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('notification_preferences')
    .select('email_enabled, push_enabled, frequency, quiet_hours_start, quiet_hours_end, consent_at')
    .eq('user_id', userId)
    .maybeSingle()
  return data as {
    email_enabled: boolean
    push_enabled: boolean
    frequency: string
    quiet_hours_start: string | null
    quiet_hours_end: string | null
    consent_at: string | null
  } | null
}

export async function getPreferredCategorySlugs(userId: string): Promise<string[]> {
  const supabase = await createClient()
  const { data } = await supabase.from('user_category_preferences').select('category:categories(slug)').eq('user_id', userId)
  return ((data ?? []) as unknown as { category: { slug: string } | null }[])
    .map((row) => row.category?.slug)
    .filter((s): s is string => Boolean(s))
}
