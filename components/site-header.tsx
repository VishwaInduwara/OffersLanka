import Link from 'next/link'
import { Search } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { NavLinks } from '@/components/nav-links'
import { ThemeToggle } from '@/components/theme-toggle'
import { LanguageSwitcher } from '@/components/language-switcher'
import { UserMenu } from '@/components/user-menu'
import { MobileNav } from '@/components/mobile-nav'
import { ACCOUNT_NAV, PRIMARY_NAV, TOOL_NAV } from '@/lib/nav'
import { getAuthContext } from '@/lib/auth'
import { getTranslation } from '@/lib/i18n/server'

export async function SiteHeader() {
  const [{ t, locale }, ctx] = await Promise.all([getTranslation(), getAuthContext()])

  const primary = PRIMARY_NAV.map((item) => ({ href: item.href, label: t(item.key) }))
  const tools = TOOL_NAV.map((item) => ({ href: item.href, label: t(item.key) }))
  const account = ACCOUNT_NAV.map((item) => ({ href: item.href, label: t(item.key), icon: item.icon }))

  const displayName = ctx?.profile?.display_name || ctx?.user.email?.split('@')[0] || 'Account'
  const email = ctx?.user.email ?? ''

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="page-container flex h-16 items-center gap-3">
        <Logo />

        <nav className="ml-3 hidden lg:block" aria-label="Primary">
          <NavLinks items={primary} ariaLabel="Primary" />
        </nav>
        <nav className="hidden xl:block" aria-label="Tools">
          <NavLinks items={tools} ariaLabel="Tools" />
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <form action="/explore" method="get" role="search" className="hidden items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 transition-colors focus-within:border-primary/60 2xl:flex">
            <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="header-search" className="sr-only">
              {t('common.search')}
            </label>
            <input
              id="header-search"
              name="q"
              type="search"
              placeholder={t('common.searchPlaceholder')}
              className="w-44 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </form>

          <ThemeToggle className="hidden sm:inline-flex" />
          <LanguageSwitcher locale={locale} className="hidden sm:inline-flex" />

          {ctx ? (
            <UserMenu
              displayName={displayName}
              email={email}
              isAdmin={ctx.isAdmin}
              labels={{
                items: account,
                admin: t('nav.admin'),
                signOut: t('nav.signOut'),
                signedInAs: 'Signed in as',
              }}
              className="hidden sm:block"
            />
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {t('nav.signIn')}
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {t('nav.createAccount')}
              </Link>
            </div>
          )}

          <MobileNav
            primary={primary}
            tools={tools}
            account={account.map(({ href, label }) => ({ href, label }))}
            isAdmin={Boolean(ctx?.isAdmin)}
            signedIn={Boolean(ctx)}
            labels={{
              menu: t('nav.menu'),
              close: t('nav.closeMenu'),
              tools: t('nav.tools'),
              signIn: t('nav.signIn'),
              createAccount: t('nav.createAccount'),
              admin: t('nav.admin'),
            }}
          />
        </div>
      </div>
    </header>
  )
}
