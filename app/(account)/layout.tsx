import { AccountNav } from '@/components/account/account-nav'
import { requireUser } from '@/lib/auth'
import { getUnreadNotificationCount } from '@/lib/data/account'

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireUser()
  const unread = await getUnreadNotificationCount(ctx.user.id)

  return (
    <div className="page-container py-8">
      <div className="grid gap-6 lg:grid-cols-[14.5rem_1fr] lg:gap-8">
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <AccountNav isAdmin={ctx.isAdmin} unreadCount={unread} />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  )
}
