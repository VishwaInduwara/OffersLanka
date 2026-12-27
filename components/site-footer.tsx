import Link from 'next/link'
import { LogoMark } from '@/components/brand/logo'
import { SyncFreshnessNote } from '@/components/sync-status'
import { FOOTER_COMPANY, FOOTER_EXPLORE, FOOTER_LEGAL } from '@/lib/nav'
import { hideDemoData } from '@/lib/data/demo'
import { getTranslation } from '@/lib/i18n/server'
import { BRAND } from '@/lib/brand'

export async function SiteFooter() {
  const [{ t }, demoHidden] = await Promise.all([getTranslation(), hideDemoData()])
  const year = new Date().getFullYear()

  const columns = [
    { title: t('footer.explore'), links: FOOTER_EXPLORE },
    { title: t('footer.company'), links: FOOTER_COMPANY },
    { title: t('footer.legal'), links: FOOTER_LEGAL },
  ]

  return (
    <footer className="mt-20 border-t border-border bg-card">
      <div className="page-container grid gap-10 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <LogoMark className="size-9" />
            <span className="font-display text-lg font-extrabold tracking-tight">
              <span className="text-foreground">Offers</span>
              <span className="text-primary">Lanka</span>
            </span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t('footer.tagline')}</p>
          {!demoHidden && (
            <p className="mt-4 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-xs leading-relaxed text-warning">
              {t('footer.demoNote')}
            </p>
          )}
        </div>

        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{column.title}</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-foreground/80 transition-colors hover:text-primary focus-visible:text-primary focus-visible:outline-none"
                  >
                    {t(link.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-border">
        <div className="page-container flex flex-col gap-2 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <p>
              © {year} {BRAND.name}. {t('footer.rights')}
            </p>
            <SyncFreshnessNote />
          </div>
          <p>
            {BRAND.domain} · Made for Sri Lankan cardholders
          </p>
        </div>
      </div>
    </footer>
  )
}
