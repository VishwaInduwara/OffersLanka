import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

/** Returns a JSON export of the signed-in user's own account data. */
export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })
  }

  const [profile, cards, preferences, notificationPrefs, favorites, categories, notifications] = await Promise.all([
    supabase.from('profiles').select('id, display_name, preferred_language, city_id, district_id, onboarding_completed, created_at').eq('id', user.id).maybeSingle(),
    supabase.from('user_cards').select('id, card_product_id, is_preferred, created_at').eq('user_id', user.id),
    supabase.from('user_preferences').select('shopping_budget, preferred_radius_km, discount_types, email_notifications, push_notifications, notification_frequency, quiet_hours_start, quiet_hours_end, consent_at').eq('user_id', user.id).maybeSingle(),
    supabase.from('notification_preferences').select('email_enabled, push_enabled, frequency, quiet_hours_start, quiet_hours_end, consent_at').eq('user_id', user.id).maybeSingle(),
    supabase.from('favorites').select('offer_id, created_at').eq('user_id', user.id),
    supabase.from('user_category_preferences').select('category_id').eq('user_id', user.id),
    supabase.from('notifications').select('id, type, title, body, link, read_at, created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(200),
  ])

  const payload = {
    exportedAt: new Date().toISOString(),
    account: { id: user.id, email: user.email, createdAt: user.created_at },
    profile: profile.data ?? null,
    cards: cards.data ?? [],
    preferences: preferences.data ?? null,
    notificationPreferences: notificationPrefs.data ?? null,
    favoriteOfferIds: (favorites.data ?? []).map((f: { offer_id: string }) => f.offer_id),
    categoryIds: (categories.data ?? []).map((c: { category_id: string }) => c.category_id),
    notifications: notifications.data ?? [],
  }

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="offerslanka-data-export.json"',
      'Cache-Control': 'no-store',
    },
  })
}
