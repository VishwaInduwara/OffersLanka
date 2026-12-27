import type { Metadata } from 'next'
import { Badge } from '@/components/ui/badge'
import { MerchantForm } from '@/components/account/merchant-form'
import { requireUser } from '@/lib/auth'
import { getReferenceData } from '@/lib/data/reference'
import { createClient } from '@/lib/supabase/server'
import { relativeTime } from '@/lib/format'

export const metadata: Metadata = {
  title: 'Merchant portal',
  robots: { index: false, follow: false },
}

const STATUS_TONE = { pending_review: 'warning', approved: 'savings', rejected: 'danger' } as const

export default async function MerchantPortalPage() {
  const ctx = await requireUser('/merchant')
  const ref = await getReferenceData()
  const supabase = await createClient()
  const { data } = await supabase
    .from('merchant_submissions')
    .select('id, title, description, payload, status, review_notes, created_at, merchant:merchants(name)')
    .eq('user_id', ctx.user.id)
    .order('created_at', { ascending: false })
    .limit(20)

  const submissions = (data ?? []) as unknown as {
    id: string
    title: string
    description: string | null
    payload: { discount_summary?: string; start_date?: string; end_date?: string }
    status: keyof typeof STATUS_TONE
    review_notes: string | null
    created_at: string
    merchant: { name: string } | null
  }[]

  return (
    <div>
      <header className="max-w-2xl">
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Merchant portal</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Represent a merchant? Submit a promotion for review. Every submission is verified against an official source
          before it is published — we never publish claims we cannot check.
        </p>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <MerchantForm merchants={ref.merchants.filter((m) => !m.is_demo).length > 0 ? ref.merchants.filter((m) => !m.is_demo) : ref.merchants} />

        <section aria-labelledby="submissions-heading" className="rounded-2xl border border-border bg-card p-5">
          <h2 id="submissions-heading" className="font-display text-lg font-bold">
            Your submissions <span className="text-muted-foreground tabular-nums">({submissions.length})</span>
          </h2>
          {submissions.length === 0 ? (
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Nothing submitted yet. Use the form to send us a promotion — you can track its review status here.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {submissions.map((s) => (
                <li key={s.id} className="rounded-xl border border-border bg-background p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{s.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {s.merchant?.name ?? 'Unknown merchant'}
                        {s.payload?.discount_summary ? ` · ${s.payload.discount_summary}` : ''}
                      </p>
                    </div>
                    <Badge tone={STATUS_TONE[s.status] ?? 'neutral'}>{s.status.replace('_', ' ')}</Badge>
                  </div>
                  {s.description && <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{s.description}</p>}
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    Submitted {relativeTime(s.created_at)}
                    {s.payload?.start_date && s.payload?.end_date ? ` · ${s.payload.start_date} → ${s.payload.end_date}` : ''}
                  </p>
                  {s.review_notes && <p className="mt-1 text-xs text-warning">Reviewer: {s.review_notes}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
