'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ClipboardList, Database, Flag, LayoutDashboard, Shield, Ticket, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

const ITEMS = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/offers', label: 'Offers', icon: Ticket },
  { href: '/admin/reports', label: 'Reports', icon: Flag },
  { href: '/admin/sources', label: 'Sources & jobs', icon: Database },
  { href: '/admin/users', label: 'Users & roles', icon: Users, adminOnly: true },
] as const

export function AdminNav({ isAdmin, openReports }: { isAdmin: boolean; openReports: number }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Admin">
      <ul className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl border border-border bg-card p-1.5">
        {ITEMS.filter((item) => !('adminOnly' in item && item.adminOnly) || isAdmin).map((item) => {
          const active = item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href)
          const badge = item.href === '/admin/reports' ? openReports : 0
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <item.icon className="size-4" aria-hidden="true" />
                {item.label}
                {badge > 0 && (
                  <span className="rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">{badge}</span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
      <p className="mt-2 flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground">
        <Shield className="size-3" aria-hidden="true" />
        Staff area — every action is written to the audit log.
        {!isAdmin && (
          <>
            <ClipboardList className="ml-1 size-3" aria-hidden="true" />
            Role management needs an admin.
          </>
        )}
      </p>
    </nav>
  )
}
