import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { ReportActions } from '@/components/admin/admin-controls'
import { requireStaff } from '@/lib/auth'
import { listReports } from '@/lib/data/admin'
import { formatDate, relativeTime } from '@/lib/format'
import { cn } from '@/lib/utils'

const REASON_LABELS: Record<string, string> = {
  expired: 'Offer expired',
  changed: 'Terms changed',
  incorrect: 'Incorrect details',
  broken_link: 'Broken source link',
  other: 'Other',
}

type Status = 'open' | 'resolved' | 'dismissed' | 'all'

export default async function AdminReportsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff()
  const sp = await searchParams
  const status: Status = (['open', 'resolved', 'dismissed', 'all'] as const).includes(sp.status as Status) ? (sp.status as Status) : 'open'
  const reports = await listReports(status)

  return (
    <div>
      <h2 className="font-display text-xl font-bold">Offer reports</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Issues flagged by users on offer pages. Resolving marks the report handled; re-verify the offer from Sources &amp; jobs.
      </p>

      <nav aria-label="Filter reports" className="mt-4 flex flex-wrap gap-1.5">
        {(['open', 'resolved', 'dismissed', 'all'] as const).map((s) => (
          <Link
            key={s}
            href={s === 'open' ? '/admin/reports' : `/admin/reports?status=${s}`}
            aria-current={status === s ? 'page' : undefined}
            className={cn(
              'rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-colors',
              status === s ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted',
            )}
          >
            {s}
          </Link>
        ))}
      </nav>

      {reports.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          No {status === 'all' ? '' : status} reports.
        </p>
      ) : (
        <ul className="mt-5 space-y-2.5">
          {reports.map((report) => (
            <li key={report.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={report.status === 'open' ? 'warning' : 'neutral'}>{report.status}</Badge>
                    <Badge tone="outline">{REASON_LABELS[report.reason] ?? report.reason}</Badge>
                  </div>
                  <p className="mt-1.5 font-semibold">
                    {report.offer ? (
                      <Link href={`/offers/${report.offer.slug}`} className="hover:text-primary">
                        {report.offer.title}
                      </Link>
                    ) : (
                      'Offer no longer available'
                    )}
                  </p>
                  {report.details && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">“{report.details}”</p>}
                  <p className="mt-1 text-xs text-muted-foreground">
                    Reported {relativeTime(report.created_at)} · {formatDate(report.created_at)}
                  </p>
                </div>
                {report.status === 'open' && <ReportActions reportId={report.id} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
