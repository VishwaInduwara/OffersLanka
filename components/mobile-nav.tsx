'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, Shield, X } from 'lucide-react'
import { LogoMark } from '@/components/brand/logo'
import { cn } from '@/lib/utils'

type NavItem = { href: string; label: string }

export function MobileNav({
  primary,
  tools,
  account,
  isAdmin,
  signedIn,
  labels,
}: {
  primary: NavItem[]
  tools: NavItem[]
  account: NavItem[]
  isAdmin: boolean
  signedIn: boolean
  labels: { menu: string; close: string; tools: string; signIn: string; createAccount: string; admin: string }
}) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  function itemClass(href: string) {
    const active = pathname === href || pathname.startsWith(`${href}/`)
    return cn(
      'flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors',
      active ? 'bg-accent text-accent-foreground' : 'text-foreground hover:bg-muted',
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={labels.menu}
        aria-expanded={open}
        className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:hidden"
      >
        <Menu className="size-4" aria-hidden="true" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={labels.menu}>
          <button
            type="button"
            aria-label={labels.close}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col overflow-y-auto border-l border-border bg-background shadow-2xl animate-fade-up">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <Link href="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
                <LogoMark className="size-8" />
                <span className="font-display text-base font-extrabold tracking-tight">
                  <span className="text-foreground">Offers</span>
                  <span className="text-primary">Lanka</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={labels.close}
                className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="flex-1 p-3" aria-label="Mobile">
              <ul className="flex flex-col gap-0.5">
                {primary.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={itemClass(item.href)} onClick={() => setOpen(false)}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>

              <p className="mt-5 px-3 pb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {labels.tools}
              </p>
              <ul className="flex flex-col gap-0.5">
                {tools.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={itemClass(item.href)} onClick={() => setOpen(false)}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>

              {signedIn && (
                <>
                  <p className="mt-5 px-3 pb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Account
                  </p>
                  <ul className="flex flex-col gap-0.5">
                    {account.map((item) => (
                      <li key={item.href}>
                        <Link href={item.href} className={itemClass(item.href)} onClick={() => setOpen(false)}>
                          {item.label}
                        </Link>
                      </li>
                    ))}
                    {isAdmin && (
                      <li>
                        <Link href="/admin" className={itemClass('/admin')} onClick={() => setOpen(false)}>
                          <Shield className="mr-2 size-4" aria-hidden="true" />
                          {labels.admin}
                        </Link>
                      </li>
                    )}
                  </ul>
                </>
              )}
            </nav>

            {!signedIn && (
              <div className="grid gap-2 border-t border-border p-4">
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  {labels.createAccount}
                </Link>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold transition-colors hover:bg-muted"
                >
                  {labels.signIn}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
