'use client'

import { useState, useTransition } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Bookmark } from 'lucide-react'
import { toast } from 'sonner'
import { toggleFavoriteAction } from '@/app/actions/favorites'
import { cn } from '@/lib/utils'

export function SaveButton({
  offerId,
  initialSaved,
  signedIn,
  className,
  withLabel = false,
}: {
  offerId: string
  initialSaved: boolean
  signedIn: boolean
  className?: string
  withLabel?: boolean
}) {
  const [saved, setSaved] = useState(initialSaved)
  const [pending, startTransition] = useTransition()
  const router = useRouter()
  const pathname = usePathname()

  function onClick() {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`)
      return
    }
    const next = !saved
    setSaved(next)
    startTransition(async () => {
      const result = await toggleFavoriteAction(offerId)
      if (!result.ok) {
        setSaved(!next)
        if (result.error === 'unauthenticated') router.push(`/login?next=${encodeURIComponent(pathname)}`)
        else toast.error('Could not update your saved offers. Please try again.')
        return
      }
      setSaved(result.saved)
      toast.success(result.saved ? 'Offer saved to your collection' : 'Offer removed from saved')
    })
  }

  const label = saved ? 'Remove from saved offers' : 'Save offer'

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60',
        withLabel ? 'h-10 border border-border bg-card px-4 hover:bg-muted' : 'size-8 hover:bg-muted',
        saved && 'text-primary',
        className,
      )}
    >
      <Bookmark className={cn('size-4', saved && 'fill-current')} aria-hidden="true" />
      {withLabel && <span>{saved ? 'Saved' : 'Save'}</span>}
    </button>
  )
}
