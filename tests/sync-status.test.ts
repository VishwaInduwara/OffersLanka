import { describe, expect, it } from 'vitest'
import { summarizeSyncStatus, type SyncSourceRow } from '@/lib/data/sync'

const source = (overrides: Partial<SyncSourceRow> = {}): SyncSourceRow => ({
  last_success_at: '2026-12-27T00:31:00.000Z',
  last_attempted_at: '2026-12-27T00:31:00.000Z',
  status: 'healthy',
  is_active: true,
  is_demo: false,
  permission_status: 'approved',
  ...overrides,
})

describe('sync freshness status', () => {
  const now = new Date('2026-12-27T08:00:00.000Z')

  it('reports fresh when the daily sync succeeded within 26 hours', () => {
    const status = summarizeSyncStatus([source()], now)
    expect(status).toMatchObject({ trackedSources: 1, failingSources: 0, stale: false, lastSuccessAt: '2026-12-27T00:31:00.000Z' })
  })

  it('goes stale when the last success is older than 26 hours', () => {
    const status = summarizeSyncStatus([source({ last_success_at: '2026-12-25T23:00:00.000Z', last_attempted_at: '2026-12-26T00:30:00.000Z', status: 'failing' })], now)
    expect(status).toMatchObject({ stale: true, failingSources: 1, lastSuccessAt: '2026-12-25T23:00:00.000Z' })
  })

  it('marks failing sources even when a success is still recent', () => {
    const status = summarizeSyncStatus([source({ status: 'failing', last_attempted_at: '2026-12-27T00:30:00.000Z' })], now)
    expect(status).toMatchObject({ failingSources: 1, stale: false })
  })

  it('ignores demo fixtures, paused and unapproved sources', () => {
    const status = summarizeSyncStatus(
      [
        source({ is_demo: true, status: 'failing', last_success_at: '2026-12-20T00:00:00.000Z' }),
        source({ is_active: false, status: 'failing', last_success_at: null }),
        source({ permission_status: 'pending', status: 'failing', last_success_at: null }),
      ],
      now,
    )
    expect(status).toMatchObject({ trackedSources: 0, failingSources: 0, stale: false, lastSuccessAt: null })
  })
})
