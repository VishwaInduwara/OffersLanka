import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

/** The daily job targets 06:00 Asia/Colombo; a success older than this counts as stale. */
export const SYNC_STALE_HOURS = 26

export type SyncSourceRow = {
  last_success_at: string | null
  last_attempted_at: string | null
  status: string
  is_active: boolean
  is_demo: boolean
  permission_status: string
}

export type SyncStatus = {
  trackedSources: number
  failingSources: number
  lastSuccessAt: string | null
  lastAttemptAt: string | null
  stale: boolean
  staleAfterHours: number
}

export function summarizeSyncStatus(rows: SyncSourceRow[], now: Date = new Date()): SyncStatus {
  const active = rows.filter((r) => r.is_active && r.permission_status === 'approved' && !r.is_demo)
  const successes = active.map((r) => r.last_success_at).filter((v): v is string => Boolean(v)).sort()
  const attempts = active.map((r) => r.last_attempted_at).filter((v): v is string => Boolean(v)).sort()
  const lastSuccessAt = successes.at(-1) ?? null
  const lastAttemptAt = attempts.at(-1) ?? null
  const stale =
    active.length > 0 &&
    (lastSuccessAt === null || now.getTime() - Date.parse(lastSuccessAt) > SYNC_STALE_HOURS * 3_600_000)

  return {
    trackedSources: active.length,
    failingSources: active.filter((r) => r.status === 'failing').length,
    lastSuccessAt,
    lastAttemptAt,
    stale,
    staleAfterHours: SYNC_STALE_HOURS,
  }
}

export type SyncStatusAggregate = {
  tracked_sources: number
  failing_sources: number
  last_success_at: string | null
  last_attempt_at: string | null
}

export const getSyncStatus = cache(async (): Promise<SyncStatus> => {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_sync_status')
  if (error) {
    console.error('[v0] getSyncStatus failed:', error.message)
    return summarizeSyncStatus([])
  }
  const row = (Array.isArray(data) ? data[0] : data) as Partial<SyncStatusAggregate> | null
  const trackedSources = Number(row?.tracked_sources ?? 0)
  const lastSuccessAt = row?.last_success_at ?? null
  const lastAttemptAt = row?.last_attempt_at ?? null
  return {
    trackedSources,
    failingSources: Number(row?.failing_sources ?? 0),
    lastSuccessAt,
    lastAttemptAt,
    stale: summarizeSyncStatus(
      trackedSources > 0
        ? [{ last_success_at: lastSuccessAt, last_attempted_at: lastAttemptAt, status: 'healthy', is_active: true, is_demo: false, permission_status: 'approved' }]
        : [],
    ).stale,
    staleAfterHours: SYNC_STALE_HOURS,
  }
})

/** Formats a timestamp in Sri Lanka time, e.g. "27 Dec 2026, 6:00 am". */
export function formatSyncTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Colombo',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)
}
