'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, Bookmark, CreditCard, LayoutDashboard, Settings, Shield, Store, User } from 'lucide-react'
import { cn } from '@/lib/utils'

const ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/my-cards', label: 'My cards', icon: CreditCard },
  { href: '/saved', label: 'Saved offers', icon: Bookmark },
  { href: '/notifications', label: 'Notifications', icon: Bell, badgeKey: 'unread' },
  { href: '/profile', label: 'Profile', icon: User },
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/merchant', label: 'Merchant portal', icon: Store },
] as const

export function AccountNav({ isAdmin, unreadCount = 0 }: { isAdmin: boolean; unreadCount?: number }) {
  const pathname = usePathname()

  const items = [
    ...ITEMS.map((item) => ({
      href: item.href,
      label: item.label,
      icon: item.icon,
      badge: 'badgeKey' in item && item.badgeKey === 'unread' ? unreadCount : 0,
    })),
    ...(isAdmin ? [{ href: '/admin', label: 'Admin', icon: Shield, badge: 0 }] : []),
  ]

  return (
    <nav aria-label="Account">
      <ul className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl border border-border bg-card p-1.5 lg:flex-col">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <item.icon className="size-4 shrink-0" aria-hidden="true" />
                {item.label}
                {item.badge > 0 && (
                  <span className="ml-auto rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground tabular-nums">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
