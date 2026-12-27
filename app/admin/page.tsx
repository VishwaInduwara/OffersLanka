import Link from 'next/link'
import { ArrowRight, BadgeCheck, Database, Flag, Ticket, TriangleAlert, Users } from 'lucide-react'
import { requireStaff } from '@/lib/auth'
import { getAdminStats, listJobs, listReports } from '@/lib/data/admin'
import { relativeTime } from '@/lib/format'

export default async function AdminOverviewPage() {
  await requireStaff()
  const [stats, jobs, reports] = await Promise.all([getAdminStats(), listJobs(6), listReports('open')])

  const cards = [
    { label: 'Live offers', value: stats.liveOffers, icon: Ticket, href: '/admin/offers', hint: `${stats.totalOffers} total in database` },
    { label: 'Pending review', value: stats.pendingOffers, icon: BadgeCheck, href: '/admin/offers?status=pending_review', hint: 'Need approval before publishing' },
    { label: 'Open reports', value: stats.openReports, icon: Flag, href: '/admin/reports', hint: 'Flagged by users' },
    { label: 'Unverified offers', value: stats.unverifiedOffers, icon: TriangleAlert, href: '/admin/offers', hint: 'Not yet checked against a source' },
    { label: 'Registered users', value: stats.users, icon: Users, href: '/admin/users', hint: 'Profiles created' },
    { label: 'Active sources', value: stats.activeSources, icon: Database, href: '/admin/sources', hint: stats.failingSources > 0 ? `${stats.failingSources} failing` : 'All healthy' },
  ]

  return (
    <div>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="group rounded-2xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <div className="flex items-center justify-between">
              <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <card.icon className="size-4" aria-hidden="true" />
              </span>
              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
            <p className="mt-3 font-display text-2xl font-extrabold tabular-nums">{card.value}</p>
            <p className="text-sm font-medium">{card.label}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{card.hint}</p>
          </Link>
        ))}
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold">Recent collection jobs</h2>
            <Link href="/admin/sources" className="text-sm font-medium text-primary hover:underline">
              Sources
            </Link>
          </div>
          {jobs.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No collection jobs have run yet. Open Sources & jobs to run a demo fixture.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border text-sm">
              {jobs.map((job) => (
                <li key={job.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{job.source?.name ?? 'Unknown source'}</p>
                    <p className="text-xs text-muted-foreground">{relativeTime(job.created_at)}</p>
                  </div>
                  <span
                    className={
                      job.status === 'succeeded'
                        ? 'rounded-full bg-savings-soft px-2 py-0.5 text-[11px] font-semibold text-savings'
                        : job.status === 'failed'
                          ? 'rounded-full bg-destructive-soft px-2 py-0.5 text-[11px] font-semibold text-destructive'
                          : 'rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground'
                    }
                  >
                    {job.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold">Newest open reports</h2>
            <Link href="/admin/reports" className="text-sm font-medium text-primary hover:underline">
              All reports
            </Link>
          </div>
          {reports.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No open reports. Users can flag offers from any offer page.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border text-sm">
              {reports.slice(0, 5).map((report) => (
                <li key={report.id} className="py-2.5">
                  <p className="truncate font-medium">{report.offer?.title ?? 'Unknown offer'}</p>
                  <p className="text-xs text-muted-foreground">
                    {report.reason} · {relativeTime(report.created_at)}
                    {report.details ? ` · ${report.details}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
