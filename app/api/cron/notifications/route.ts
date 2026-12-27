import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { BRAND } from '@/lib/brand'
import { formatDate, todayInColombo } from '@/lib/format'

export const maxDuration = 60

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return true // local/dev: no secret configured
  return req.headers.get('authorization') === `Bearer ${secret}`
}

function addDays(day: string, days: number): string {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * Sends "saved offer expiring soon" notifications (in-app + optional email via
 * Resend) for users who consented. Idempotent: dedupe_key prevents duplicates.
 * Schedule with Vercel Cron, e.g. daily at 01:00 UTC (06:30 Colombo).
 */
export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ error: 'service_role_not_configured' }, { status: 503 })

  const supabase = createAdminClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const today = todayInColombo()
  const soon = addDays(today, 3)

  const { data: expiring } = await supabase
    .from('offers')
    .select('id, slug, title, end_date, merchant:merchants(name)')
    .eq('status', 'published')
    .eq('is_demo', false)
    .gte('end_date', today)
    .lte('end_date', soon)

  const offers = (expiring ?? []) as unknown as { id: string; slug: string; title: string; end_date: string; merchant: { name: string } | null }[]
  if (offers.length === 0) return NextResponse.json({ ok: true, expiringOffers: 0, notifications: 0, emails: 0 })

  const offerIds = offers.map((o) => o.id)
  const { data: favs } = await supabase.from('favorites').select('user_id, offer_id').in('offer_id', offerIds)
  const favorites = (favs ?? []) as { user_id: string; offer_id: string }[]
  if (favorites.length === 0) return NextResponse.json({ ok: true, expiringOffers: offers.length, notifications: 0, emails: 0 })

  const userIds = [...new Set(favorites.map((f) => f.user_id))]
  const { data: prefs } = await supabase
    .from('notification_preferences')
    .select('user_id, email_enabled, push_enabled, consent_at')
    .in('user_id', userIds)
  const prefsByUser = new Map(
    ((prefs ?? []) as { user_id: string; email_enabled: boolean; push_enabled: boolean; consent_at: string | null }[]).map((p) => [p.user_id, p]),
  )

  const offerById = new Map(offers.map((o) => [o.id, o]))
  const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null
  const from = process.env.NOTIFICATION_FROM_EMAIL || `${BRAND.name} <onboarding@resend.dev>`

  let created = 0
  let emailsSent = 0
  const emailByUser = new Map<string, { title: string; slug: string; merchant: string; end_date: string }[]>()

  for (const fav of favorites) {
    const pref = prefsByUser.get(fav.user_id)
    if (!pref || !pref.consent_at || (!pref.email_enabled && !pref.push_enabled)) continue
    const offer = offerById.get(fav.offer_id)
    if (!offer) continue

    const { data: inserted } = await supabase
      .from('notifications')
      .upsert(
        {
          user_id: fav.user_id,
          type: 'expiring_soon',
          title: `${offer.title} ends soon`,
          body: `Your saved offer at ${offer.merchant?.name ?? 'a merchant'} ends on ${formatDate(offer.end_date)}.`,
          link: `/offers/${offer.slug}`,
          dedupe_key: `expiring:${fav.user_id}:${fav.offer_id}:${offer.end_date}`,
        },
        { onConflict: 'dedupe_key', ignoreDuplicates: true },
      )
      .select('id')
    if (!inserted || inserted.length === 0) continue
    created += 1

    if (pref.email_enabled && resend) {
      const list = emailByUser.get(fav.user_id) ?? []
      list.push({ title: offer.title, slug: offer.slug, merchant: offer.merchant?.name ?? 'a merchant', end_date: offer.end_date })
      emailByUser.set(fav.user_id, list)
    }
  }

  if (resend) {
    for (const [userId, items] of emailByUser) {
      try {
        const { data: userRes } = await supabase.auth.admin.getUserById(userId)
        const to = userRes?.user?.email
        if (!to) continue
        const rows = items
          .map((i) => `<li><strong>${i.title}</strong> at ${i.merchant} — ends ${formatDate(i.end_date)} · <a href="${BRAND.url}/offers/${i.slug}">View offer</a></li>`)
          .join('')
        await resend.emails.send({
          from,
          to,
          subject: `${items.length} saved offer${items.length === 1 ? '' : 's'} ending soon on ${BRAND.name}`,
          html: `<p>Hi,</p><p>These saved offers are ending in the next three days:</p><ul>${rows}</ul><p>You are receiving this because you enabled email alerts in your ${BRAND.name} settings.</p>`,
        })
        emailsSent += 1
      } catch (err) {
        console.error('[v0] notification email failed:', err instanceof Error ? err.message : String(err))
      }
    }
  }

  return NextResponse.json({ ok: true, expiringOffers: offers.length, notifications: created, emails: emailsSent })
}
