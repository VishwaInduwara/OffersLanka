import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { runCollectionJob } from '@/lib/collectors/runner'

export const maxDuration = 60

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return true
  return req.headers.get('authorization') === `Bearer ${secret}`
}

/**
 * Scheduled collection: runs every active source whose permission is approved.
 * Results always land in extraction_results for manual review — never published
 * automatically. Protect with CRON_SECRET when deployed.
 */
export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ error: 'service_role_not_configured' }, { status: 503 })

  const supabase = createAdminClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: sources } = await supabase
    .from('source_registry')
    .select('id, name')
    .eq('is_active', true)
    .eq('permission_status', 'approved')

  const results: Array<{ source: string; status: string; stats?: Record<string, unknown>; error?: string }> = []
  for (const source of (sources ?? []) as { id: string; name: string }[]) {
    try {
      const result = await runCollectionJob(source.id)
      results.push({ source: source.name, status: result.status, stats: result.stats, error: result.error })
    } catch (err) {
      results.push({ source: source.name, status: 'failed', error: err instanceof Error ? err.message : 'Unknown error' })
    }
  }

  return NextResponse.json({ ok: true, ran: results.length, results })
}
