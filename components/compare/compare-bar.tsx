'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { X } from 'lucide-react'
import {
  clearCompare,
  readCompare,
  removeFromCompare,
  subscribeCompare,
  type CompareEntry,
} from '@/lib/compare-store'

/** Floating comparison tray; appears when offers have been queued for comparison. */
export function CompareBar() {
  const pathname = usePathname()
  const [entries, setEntries] = useState<CompareEntry[]>([])

  useEffect(() => {
    const sync = (next: CompareEntry[]) => setEntries(next)
    sync(readCompare())
    return subscribeCompare(sync)
  }, [])

  // Hidden where the tray would cover primary controls or duplicate the page itself.
  if (entries.length === 0 || pathname === '/compare' || pathname === '/assistant') return null

  const ids = entries.map((e) => e.id).join(',')

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-3 sm:px-6 sm:pb-4">
      <div
        role="region"
        aria-label="Compare offers"
        className="pointer-events-auto mx-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-2xl border border-border bg-card/95 p-2.5 pl-4 shadow-xl shadow-black/10 backdrop-blur-md"
      >
        <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Compare ({entries.length})
        </span>
        <ul className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {entries.map((entry) => (
            <li key={entry.id}>
              <span className="inline-flex max-w-[14rem] items-center gap-1 rounded-full bg-muted py-1 pr-1 pl-2.5 text-xs text-foreground">
                <span className="truncate">{entry.merchant}</span>
                <button
                  type="button"
                  onClick={() => removeFromCompare(entry.id)}
                  aria-label={`Remove ${entry.merchant} from comparison`}
                  className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={clearCompare}
          className="rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Clear
        </button>
        <Link
          href={`/compare?ids=${encodeURIComponent(ids)}`}
          className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Compare side by side
        </Link>
      </div>
    </div>
  )
}
