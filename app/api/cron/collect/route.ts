import { NextResponse } from 'next/server'
import { runScheduledCollection } from '@/lib/collectors/runner'

export const maxDuration = 60

/**
 * Vercel invokes this route once a day at 00:30 UTC (06:00 Asia/Colombo) — see
 * vercel.json. When CRON_SECRET is configured the request must carry it; without
 * a secret, production only accepts Vercel's own cron header.
 */
function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET
  if (secret) return req.headers.get('authorization') === `Bearer ${secret}`
  if (process.env.VERCEL_ENV !== 'production' && process.env.NODE_ENV !== 'production') return true
  return req.headers.get('x-vercel-cron') !== null
}

export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: 'service_role_not_configured' }, { status: 503 })
  }

  try {
    const summary = await runScheduledCollection(null)
    return NextResponse.json({ ok: summary.failed === 0, ...summary })
  } catch (err) {
    console.error('[v0] scheduled collection failed:', err instanceof Error ? err.message : String(err))
    return NextResponse.json({ ok: false, error: 'scheduled_collection_failed' }, { status: 500 })
  }
}
