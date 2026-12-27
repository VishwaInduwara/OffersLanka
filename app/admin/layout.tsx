import type { Metadata } from 'next'
import { AdminNav } from '@/components/admin/admin-nav'
import { requireStaff } from '@/lib/auth'
import { getAdminStats } from '@/lib/data/admin'

export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s · Admin · OffersLanka' },
  robots: { index: false, follow: false },
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireStaff()
  let openReports = 0
  try {
    openReports = (await getAdminStats()).openReports
  } catch {
    openReports = 0
  }

  return (
    <div className="page-container py-8">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Operations console</p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Admin</h1>
      </header>
      <AdminNav isAdmin={ctx.isAdmin} openReports={openReports} />
      <div className="mt-6">{children}</div>
    </div>
  )
}
