import { Badge } from '@/components/ui/badge'
import { ExtractionActions, SourceControls, SyncNowButton } from '@/components/admin/admin-controls'
import { requireStaff } from '@/lib/auth'
import { listExtractions, listJobs, listSources } from '@/lib/data/admin'
import { formatSyncTime, getSyncStatus } from '@/lib/data/sync'
import { formatCurrency, formatDate, relativeTime } from '@/lib/format'

const STATUS_TONE = { healthy: 'savings', idle: 'neutral', degraded: 'warning', failing: 'danger' } as const
const JOB_TONE = { succeeded: 'savings', failed: 'danger', running: 'warning', queued: 'neutral', skipped: 'neutral' } as const

export default async function AdminSourcesPage() {
  await requireStaff()
  const [sources, jobs, pending, sync] = await Promise.all([listSources(), listJobs(12), listExtractions('pending_review', 12), getSyncStatus()])

  return (
    <div className="space-y-10">
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold">Daily sync</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Real sources are collected once every 24 hours at <strong>6:00 AM Sri Lanka time (00:30 UTC)</strong>. New offers
            are verified against the source and published; uncertain ones wait in the review queue. If a sync fails, today&apos;s
            previously verified offers stay live and the site shows a freshness warning.
          </p>
          <p className="mt-2 text-sm" aria-live="polite">
            Last successful update:{' '}
            <strong className="font-semibold">
              {sync.lastSuccessAt ? `${formatSyncTime(sync.lastSuccessAt)} (Sri Lanka time)` : 'Never'}
            </strong>
            {sync.failingSources > 0 && <span className="ml-2 text-destructive">{sync.failingSources} failing</span>}
            {sync.trackedSources === 0 && <span className="ml-2 text-muted-foreground">No active real sources</span>}
          </p>
        </div>
        <SyncNowButton disabled={sync.trackedSources === 0} />
      </section>

      <section>
        <h2 className="font-display text-xl font-bold">Source registry</h2>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Collection only runs for sources marked <strong>approved</strong> and <strong>active</strong>. The fetcher
          refuses non-HTTPS URLs, hosts outside the registered domain, redirects, oversized bodies and slow responses.
          Demo fixtures are served from local files, only queue extractions for review, and never run in production.
        </p>

        <ul className="mt-5 space-y-3">
          {sources.map((source) => (
            <li key={source.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={STATUS_TONE[source.status]}>{source.status}</Badge>
                    <Badge tone={source.permission_status === 'approved' ? 'primary' : source.permission_status === 'pending' ? 'warning' : 'danger'}>
                      permission: {source.permission_status}
                    </Badge>
                    <Badge tone="neutral">{source.source_type}</Badge>
                    {source.is_demo && <Badge tone="neutral">demo fixture</Badge>}
                    {!source.is_active && <Badge tone="neutral">paused</Badge>}
                  </div>
                  <h3 className="mt-1.5 font-semibold">{source.name}</h3>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {source.institution ?? 'Unknown institution'} · {source.url}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Domain allowlist: <span className="font-mono">{source.allowed_domain}</span> · method: {source.collection_method ?? 'n/a'}
                    {source.adapter_key ? ` · adapter: ${source.adapter_key}` : ''} · schedule: {source.schedule}
                    {source.last_success_at ? ` · last success ${relativeTime(source.last_success_at)}` : ' · never succeeded'}
                  </p>
                  {source.error_message && <p className="mt-1 text-xs font-medium text-destructive">Last error: {source.error_message}</p>}
                </div>
                <SourceControls sourceId={source.id} isActive={source.is_active} permission={source.permission_status} canRun={source.is_active && source.permission_status === 'approved'} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold">Extraction queue</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Nothing is published automatically. Approving creates a <strong>pending review</strong> offer using the merchant
              and bank matched from the extraction.
            </p>
          </div>
          <Badge tone={pending.length > 0 ? 'warning' : 'neutral'}>{pending.length} pending</Badge>
        </div>

        {pending.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
            No extractions waiting. Uncertain offers from the daily sync land here for review.
          </p>
        ) : (
          <ul className="mt-5 space-y-3">
            {pending.map((row) => {
              const ex = row.extracted as Record<string, unknown>
              return (
                <li key={row.id} className="rounded-2xl border border-border bg-card p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="outline">{String(ex.discount_type ?? 'unknown')}</Badge>
                        <Badge tone="neutral">confidence {Math.round(Number(row.confidence ?? 0) * 100)}%</Badge>
                        <Badge tone="neutral">{String(ex.method ?? 'heuristic')}</Badge>
                      </div>
                      <h3 className="mt-1.5 font-semibold">{String(ex.title ?? 'Untitled')}</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {String(ex.merchant_name ?? 'Unknown merchant')}
                        {ex.bank_name ? ` · ${String(ex.bank_name)}` : ' · merchant-wide'} ·{' '}
                        {ex.discount_percent ? `${String(ex.discount_percent)}%` : ''}
                        {ex.fixed_amount ? formatCurrency(Number(ex.fixed_amount)) : ''}
                        {ex.cashback_amount ? ` cashback ${formatCurrency(Number(ex.cashback_amount))}` : ''}
                        {ex.min_purchase ? ` · min ${formatCurrency(Number(ex.min_purchase))}` : ''}
                        {ex.end_date ? ` · until ${formatDate(String(ex.end_date))}` : ''}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">{String(ex.description ?? '')}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Source: {row.source?.name ?? 'unknown'} · extracted {relativeTime(row.created_at)}
                      </p>
                    </div>
                    <ExtractionActions extractionId={row.id} />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-display text-xl font-bold">Recent collection jobs</h2>
        {jobs.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
            No jobs yet.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs tracking-wide text-muted-foreground uppercase">
                  <th className="p-3.5 font-semibold">Source</th>
                  <th className="p-3.5 font-semibold">Status</th>
                  <th className="p-3.5 font-semibold">Started</th>
                  <th className="p-3.5 font-semibold">Stats</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id} className="border-b border-border last:border-b-0">
                    <td className="p-3.5 font-medium">{job.source?.name ?? 'Unknown'}</td>
                    <td className="p-3.5">
                      <Badge tone={JOB_TONE[job.status]}>{job.status}</Badge>
                      {job.error_message && <span className="mt-1 block max-w-xs text-xs text-destructive">{job.error_message}</span>}
                    </td>
                    <td className="p-3.5 text-xs text-muted-foreground">{relativeTime(job.started_at ?? job.created_at)}</td>
                    <td className="p-3.5 text-xs text-muted-foreground">
                      {job.stats && Object.keys(job.stats).length > 0
                        ? Object.entries(job.stats)
                            .map(([k, v]) => `${k}: ${String(v)}`)
                            .join(' · ')
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
