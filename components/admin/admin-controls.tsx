'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Archive, Check, CheckCircle2, Loader2, Play, Pause, RefreshCw, ShieldPlus, ShieldMinus, X } from 'lucide-react'
import { toast } from 'sonner'
import {
  resolveReportAction,
  reviewExtractionAction,
  runSourceAction,
  setOfferStatusAction,
  setUserRoleAction,
  syncAllSourcesAction,
  toggleSourceAction,
} from '@/app/actions/admin'
import { cn } from '@/lib/utils'

function useAction() {
  const router = useRouter()
  const [pending, setPending] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  function run(key: string, fn: () => Promise<{ ok: boolean; error?: string; message?: string }>, onSuccess?: () => void) {
    setPending(key)
    startTransition(async () => {
      const result = await fn()
      setPending(null)
      if (!result.ok) {
        toast.error(result.error ?? 'Something went wrong.')
        return
      }
      if (result.message) toast.success(result.message)
      onSuccess?.()
      router.refresh()
    })
  }
  return { pending, run }
}

const btn =
  'inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50'

export function OfferStatusButtons({ offerId, status }: { offerId: string; status: string }) {
  const { pending, run } = useAction()
  const approveKey = `approve-${offerId}`
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {status !== 'published' && (
        <button
          type="button"
          className={cn(btn, 'border-primary/40 text-primary')}
          disabled={Boolean(pending)}
          onClick={() => run(approveKey, () => setOfferStatusAction({ id: offerId, status: 'published' }))}
        >
          {pending === approveKey ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Check className="size-3.5" aria-hidden="true" />}
          Approve & publish
        </button>
      )}
      {status === 'pending_review' && (
        <button
          type="button"
          className={cn(btn, 'text-destructive')}
          disabled={Boolean(pending)}
          onClick={() => run(`reject-${offerId}`, () => setOfferStatusAction({ id: offerId, status: 'rejected' }))}
        >
          {pending === `reject-${offerId}` ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <X className="size-3.5" aria-hidden="true" />}
          Reject
        </button>
      )}
      {status === 'published' && (
        <button
          type="button"
          className={btn}
          disabled={Boolean(pending)}
          onClick={() => run(`archive-${offerId}`, () => setOfferStatusAction({ id: offerId, status: 'archived' }))}
        >
          {pending === `archive-${offerId}` ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Archive className="size-3.5" aria-hidden="true" />}
          Archive
        </button>
      )}
      <Link href={`/admin/offers/${offerId}`} className={btn}>
        Edit
      </Link>
    </div>
  )
}

export function ReportActions({ reportId }: { reportId: string }) {
  const { pending, run } = useAction()
  return (
    <div className="flex items-center justify-end gap-1.5">
      <button
        type="button"
        className={cn(btn, 'border-savings/40 text-savings')}
        disabled={Boolean(pending)}
        onClick={() => run(`resolve-${reportId}`, () => resolveReportAction({ id: reportId, status: 'resolved' }))}
      >
        {pending === `resolve-${reportId}` ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="size-3.5" aria-hidden="true" />}
        Resolve
      </button>
      <button
        type="button"
        className={btn}
        disabled={Boolean(pending)}
        onClick={() => run(`dismiss-${reportId}`, () => resolveReportAction({ id: reportId, status: 'dismissed' }))}
      >
        Dismiss
      </button>
    </div>
  )
}

export function SyncNowButton({ disabled }: { disabled?: boolean }) {
  const { pending, run } = useAction()
  const key = 'sync-all'
  return (
    <button
      type="button"
      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
      disabled={Boolean(pending) || disabled}
      onClick={() => run(key, () => syncAllSourcesAction())}
    >
      {pending === key ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="size-4" aria-hidden="true" />}
      {pending === key ? 'Syncing…' : 'Sync now'}
    </button>
  )
}

export function SourceControls({ sourceId, isActive, permission, canRun }: { sourceId: string; isActive: boolean; permission: string; canRun: boolean }) {
  const { pending, run } = useAction()
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <button
        type="button"
        className={cn(btn, 'border-primary/40 text-primary')}
        disabled={Boolean(pending) || !canRun}
        title={!canRun ? 'Activate the source first' : undefined}
        onClick={() => run(`run-${sourceId}`, () => runSourceAction({ id: sourceId }))}
      >
        {pending === `run-${sourceId}` ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Play className="size-3.5" aria-hidden="true" />}
        Run now
      </button>
      <button
        type="button"
        className={btn}
        disabled={Boolean(pending) || (permission !== 'approved' && !isActive)}
        onClick={() => run(`toggle-${sourceId}`, () => toggleSourceAction({ id: sourceId, is_active: !isActive }))}
      >
        {pending === `toggle-${sourceId}` ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : isActive ? (
          <Pause className="size-3.5" aria-hidden="true" />
        ) : (
          <RefreshCw className="size-3.5" aria-hidden="true" />
        )}
        {isActive ? 'Pause' : 'Activate'}
      </button>
    </div>
  )
}

export function ExtractionActions({ extractionId }: { extractionId: string }) {
  const { pending, run } = useAction()
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        className={cn(btn, 'border-savings/40 text-savings')}
        disabled={Boolean(pending)}
        onClick={() => run(`ex-approve-${extractionId}`, () => reviewExtractionAction({ id: extractionId, decision: 'approve' }))}
      >
        {pending === `ex-approve-${extractionId}` ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Check className="size-3.5" aria-hidden="true" />}
        Create draft offer
      </button>
      <button
        type="button"
        className={cn(btn, 'text-destructive')}
        disabled={Boolean(pending)}
        onClick={() => run(`ex-reject-${extractionId}`, () => reviewExtractionAction({ id: extractionId, decision: 'reject' }))}
      >
        Reject
      </button>
    </div>
  )
}

const ROLE_LABELS: Record<string, string> = { merchant: 'Merchant', moderator: 'Moderator', admin: 'Admin' }

export function RoleControls({ userId, roles, disabled }: { userId: string; roles: string[]; disabled?: boolean }) {
  const { pending, run } = useAction()
  if (disabled) return <span className="text-xs text-muted-foreground">Admin only</span>
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {(['merchant', 'moderator', 'admin'] as const).map((role) => {
        const has = roles.includes(role)
        const key = `${role}-${userId}`
        return (
          <button
            key={role}
            type="button"
            className={cn(btn, has ? 'border-primary/50 bg-accent text-accent-foreground' : '')}
            disabled={Boolean(pending)}
            aria-pressed={has}
            onClick={() => run(key, () => setUserRoleAction({ userId, role, action: has ? 'revoke' : 'grant' }))}
          >
            {pending === key ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : has ? (
              <ShieldMinus className="size-3.5" aria-hidden="true" />
            ) : (
              <ShieldPlus className="size-3.5" aria-hidden="true" />
            )}
            {ROLE_LABELS[role]}
          </button>
        )
      })}
    </div>
  )
}
