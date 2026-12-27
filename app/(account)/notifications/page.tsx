import type { Metadata } from 'next'
import Link from 'next/link'
import { NotificationsList } from '@/components/account/notifications-list'
import { requireUser } from '@/lib/auth'
import { getNotifications } from '@/lib/data/account'

export const metadata: Metadata = {
  title: 'Notifications',
  robots: { index: false, follow: false },
}

export default async function NotificationsPage() {
  const ctx = await requireUser('/notifications')
  const items = await getNotifications(ctx.user.id)

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Notifications</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Alerts about saved offers expiring soon, new offers matching your cards and updates from our team.
          </p>
        </div>
        <Link href="/settings" className="text-sm font-medium text-primary hover:underline">
          Notification settings
        </Link>
      </header>

      <div className="mt-6">
        <NotificationsList items={items} />
      </div>
    </div>
  )
}
