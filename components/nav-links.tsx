'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

export function NavLinks({
  items,
  ariaLabel,
  className,
  itemClassName,
}: {
  items: { href: string; label: string }[]
  ariaLabel: string
  className?: string
  itemClassName?: string
}) {
  const pathname = usePathname()
  return (
    <ul className={cn('flex items-center gap-0.5', className)} aria-label={ariaLabel}>
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex items-center rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                active && 'bg-accent text-accent-foreground',
                itemClassName,
              )}
            >
              {item.label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
