'use client'

import { useState } from 'react'
import { Check, Link2 } from 'lucide-react'
import { toast } from 'sonner'

export function ShareBar() {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      toast.success('Link copied — share these filters')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Could not copy the link on this browser')
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label="Copy link to these results"
      title="Copy link to these results"
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {copied ? <Check className="size-4 text-savings" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />}
      <span className="hidden sm:inline">Share</span>
    </button>
  )
}
