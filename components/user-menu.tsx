'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Bell,
  Bookmark,
  ChevronDown,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  Store,
  User,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { initials } from '@/lib/format'
import { cn } from '@/lib/utils'

const ICONS = {
  dashboard: LayoutDashboard,
  card: CreditCard,
  bookmark: Bookmark,
  bell: Bell,
  user: User,
  settings: Settings,
  store: Store,
} as const

export type AccountMenuLabels = {
  items: { href: string; label: string; icon: keyof typeof ICONS }[]
  admin: string
  signOut: string
  signedInAs: string
}

export function UserMenu({
  displayName,
  email,
  isAdmin,
  labels,
  className,
}: {
  displayName: string
  email: string
  isAdmin: boolean
  labels: AccountMenuLabels
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    if (!open) return
    function onPointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false)
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  async function signOut() {
    setSigningOut(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    setOpen(false)
    router.push('/')
    router.refresh()
  }

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${displayName}`}
        className="flex items-center gap-1.5 rounded-full border border-border bg-card p-0.5 pr-1.5 transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
          {initials(displayName) || 'U'}
        </span>
        <ChevronDown className={cn('size-3.5 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-64 origin-top-right overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-lg shadow-black/5 animate-fade-up"
        >
          <div className="border-b border-border px-4 py-3">
            <p className="text-xs text-muted-foreground">{labels.signedInAs}</p>
            <p className="truncate text-sm font-semibold">{displayName}</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </div>
          <ul className="p-1.5">
            {labels.items.map((item) => {
              const Icon = ICONS[item.icon]
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                  >
                    <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                    {item.label}
                  </Link>
                </li>
              )
            })}
            {isAdmin && (
              <li>
                <Link
                  href="/admin"
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                >
                  <Shield className="size-4 text-muted-foreground" aria-hidden="true" />
                  {labels.admin}
                </Link>
              </li>
            )}
          </ul>
          <div className="border-t border-border p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={signOut}
              disabled={signingOut}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-destructive transition-colors hover:bg-destructive-soft focus-visible:bg-destructive-soft focus-visible:outline-none disabled:opacity-60"
            >
              <LogOut className="size-4" aria-hidden="true" />
              {signingOut ? '…' : labels.signOut}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
