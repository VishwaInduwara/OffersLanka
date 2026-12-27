'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bell, Check, CheckCheck, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  deleteNotificationAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from '@/app/actions/notifications'
import { EmptyState } from '@/components/ui/empty-state'
import { relativeTime } from '@/lib/format'
import type { NotificationRow } from '@/types'
import { cn } from '@/lib/utils'

export function NotificationsList({ items }: { items: NotificationRow[] }) {
  const router = useRouter()
  const [rows, setRows] = useState(items)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const unread = rows.filter((r) => !r.read_at).length

  function markRead(row: NotificationRow) {
    if (row.read_at) return
    setPendingId(row.id)
    startTransition(async () => {
      const result = await markNotificationReadAction({ id: row.id })
      setPendingId(null)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setRows((list) => list.map((r) => (r.id === row.id ? { ...r, read_at: new Date().toISOString() } : r)))
      router.refresh()
    })
  }

  function markAll() {
    setPendingId('all')
    startTransition(async () => {
      const result = await markAllNotificationsReadAction()
      setPendingId(null)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      const now = new Date().toISOString()
      setRows((list) => list.map((r) => ({ ...r, read_at: r.read_at ?? now })))
      toast.success('All notifications marked as read')
      router.refresh()
    })
  }

  function remove(row: NotificationRow) {
    setPendingId(row.id)
    startTransition(async () => {
      const result = await deleteNotificationAction({ id: row.id })
      setPendingId(null)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setRows((list) => list.filter((r) => r.id !== row.id))
      router.refresh()
    })
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<Bell className="size-6" aria-hidden="true" />}
        title="No notifications yet"
        description="When a saved offer is about to expire or a new offer matches your cards, it will appear here. Choose what you want in Settings."
        actionHref="/settings"
        actionLabel="Notification settings"
      />
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
          <span className="font-semibold text-foreground tabular-nums">{unread}</span> unread of {rows.length}
        </p>
        <button
          type="button"
          onClick={markAll}
          disabled={unread === 0 || Boolean(pendingId)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
        >
          {pendingId === 'all' ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <CheckCheck className="size-4" aria-hidden="true" />}
          Mark all as read
        </button>
      </div>

      <ul className="mt-4 space-y-2.5">
        {rows.map((row) => {
          const busy = pendingId === row.id
          const unreadRow = !row.read_at
          return (
            <li
              key={row.id}
              className={cn(
                'flex items-start gap-3 rounded-2xl border px-4 py-3.5 transition-colors',
                unreadRow ? 'border-primary/30 bg-accent/50' : 'border-border bg-card',
              )}
            >
              <span
                className={cn(
                  'mt-1 flex size-8 shrink-0 items-center justify-center rounded-xl',
                  unreadRow ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                )}
                aria-hidden="true"
              >
                <Bell className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold">{row.title}</h2>
                  {unreadRow && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground uppercase">
                      New
                    </span>
                  )}
                </div>
                {row.body && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{row.body}</p>}
                <p className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span>{relativeTime(row.created_at)}</span>
                  {row.link && (
                    <Link href={row.link} className="font-medium text-primary hover:underline" onClick={() => markRead(row)}>
                      Open offer
                    </Link>
                  )}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {unreadRow && (
                  <button
                    type="button"
                    onClick={() => markRead(row)}
                    disabled={busy}
                    aria-label="Mark as read"
                    title="Mark as read"
                    className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Check className="size-4" aria-hidden="true" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(row)}
                  disabled={busy}
                  aria-label="Delete notification"
                  title="Delete"
                  className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive-soft hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
