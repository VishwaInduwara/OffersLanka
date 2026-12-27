'use client'

import { useState, useTransition } from 'react'
import { Flag, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { reportOfferAction } from '@/app/actions/reports'

const REASONS = [
  { value: 'expired', label: 'The offer has expired or is no longer valid' },
  { value: 'changed', label: 'The discount or terms have changed' },
  { value: 'incorrect', label: 'Details are incorrect (merchant, dates, eligibility)' },
  { value: 'broken_link', label: 'The official source link is broken' },
  { value: 'other', label: 'Something else' },
]

export function ReportDialog({ offerId }: { offerId: string }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState(REASONS[0].value)
  const [details, setDetails] = useState('')
  const [pending, startTransition] = useTransition()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const result = await reportOfferAction({ offer_id: offerId, reason, details })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success('Thanks — our team will check this offer.')
      setOpen(false)
      setDetails('')
    })
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none rounded-md px-1"
      >
        <Flag className="size-3.5" aria-hidden="true" />
        Report an issue
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="report-title">
          <button
            type="button"
            aria-label="Close report dialog"
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => !pending && setOpen(false)}
          />
          <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl animate-fade-up">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="report-title" className="font-display text-lg font-bold">
                  Report an issue
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Tell us what looks wrong so we can re-verify this offer with the source.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpen(false)}
                disabled={pending}
                className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={submit} className="mt-4 space-y-4">
              <fieldset>
                <legend className="mb-2 text-sm font-medium">What is wrong?</legend>
                <div className="space-y-2">
                  {REASONS.map((r) => (
                    <label
                      key={r.value}
                      className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border px-3 py-2.5 text-sm transition-colors has-[:checked]:border-primary has-[:checked]:bg-accent"
                    >
                      <input
                        type="radio"
                        name="reason"
                        value={r.value}
                        checked={reason === r.value}
                        onChange={() => setReason(r.value)}
                        className="mt-0.5 size-4 accent-[var(--primary)]"
                      />
                      {r.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor="report-details" className="mb-1.5 block text-sm font-medium">
                  Details <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <textarea
                  id="report-details"
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="e.g. The branch said the offer ended last week."
                  className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  disabled={pending}
                  className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-semibold transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-70"
                >
                  {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                  {pending ? 'Sending…' : 'Send report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
