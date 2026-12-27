'use client'

import { useEffect, useState } from 'react'
import { ArrowLeftRight, Check } from 'lucide-react'
import { toast } from 'sonner'
import {
  COMPARE_MAX,
  readCompare,
  subscribeCompare,
  toggleCompare,
  type CompareEntry,
} from '@/lib/compare-store'
import { cn } from '@/lib/utils'

export function CompareButton({
  entry,
  className,
  withLabel = false,
}: {
  entry: CompareEntry
  className?: string
  withLabel?: boolean
}) {
  const [active, setActive] = useState(false)

  useEffect(() => {
    const sync = (entries: CompareEntry[]) => setActive(entries.some((e) => e.id === entry.id))
    sync(readCompare())
    return subscribeCompare(sync)
  }, [entry.id])

  function onClick() {
    const result = toggleCompare(entry)
    if (result.full) {
      toast.info(`You can compare up to ${COMPARE_MAX} offers. Remove one to add another.`)
      return
    }
    setActive(result.added)
    if (result.added) toast.success('Added to the compare tray')
  }

  const label = active ? 'Remove from comparison' : 'Add to comparison'

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        withLabel ? 'h-10 border border-border bg-card px-4 hover:bg-muted' : 'size-8 hover:bg-muted',
        active && 'text-primary',
        className,
      )}
    >
      {active ? <Check className="size-4" aria-hidden="true" /> : <ArrowLeftRight className="size-4" aria-hidden="true" />}
      {withLabel && <span>{active ? 'Comparing' : 'Compare'}</span>}
    </button>
  )
}
