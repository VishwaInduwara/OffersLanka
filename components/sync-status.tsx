import { RefreshCw, TriangleAlert } from 'lucide-react'
import { formatSyncTime, getSyncStatus } from '@/lib/data/sync'
import { cn } from '@/lib/utils'

/**
 * Shown under the header only when the daily sync is failing or overdue. We keep
 * showing the previously verified offers and tell the visitor how fresh they are.
 */
export async function SyncWarningBanner() {
  const status = await getSyncStatus()
  if (status.trackedSources === 0) return null
  if (!status.stale && status.failingSources === 0) return null

  return (
    <div role="status" aria-live="polite" className="border-b border-warning/30 bg-warning-soft">
      <div className="page-container flex items-start gap-2.5 py-2.5 text-sm leading-relaxed text-warning">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          {status.lastSuccessAt ? (
            <>
              Today&apos;s offer sync didn&apos;t complete. You&apos;re seeing previously verified offers from{' '}
              <strong className="font-semibold">{formatSyncTime(status.lastSuccessAt)}</strong> — details may have changed, so
              confirm with your bank before paying.
            </>
          ) : (
            <>
              Offer sync hasn&apos;t completed yet. Verified offers will appear here once the first sync succeeds — we never fill
              the gap with placeholder offers.
            </>
          )}
        </p>
      </div>
    </div>
  )
}

/** Compact "last successful update" line for the home page and footer. */
export async function SyncFreshnessNote({ className }: { className?: string }) {
  const status = await getSyncStatus()
  if (status.trackedSources === 0) return null
  if (!status.lastSuccessAt) return null

  return (
    <p className={cn('inline-flex items-center gap-1.5 text-xs text-muted-foreground', className)}>
      <RefreshCw className="size-3.5 shrink-0" aria-hidden="true" />
      <span>
        Offers last verified &amp; updated{' '}
        <time dateTime={status.lastSuccessAt} className="font-medium text-foreground">
          {formatSyncTime(status.lastSuccessAt)}
        </time>{' '}
        (Sri Lanka time)
        {status.stale || status.failingSources > 0 ? ' · showing previously verified offers' : ''}
      </span>
    </p>
  )
}
