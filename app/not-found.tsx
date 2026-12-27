import Link from 'next/link'
import { Compass, SearchX } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="page-container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <SearchX className="size-6" aria-hidden="true" />
      </span>
      <p className="mt-5 text-xs font-semibold tracking-[0.14em] text-primary uppercase">404</p>
      <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">We couldn&apos;t find that page</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        The link may be out of date, or the offer may have ended and been archived. Try exploring live offers instead.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Link
          href="/explore"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Compass className="size-4" aria-hidden="true" />
          Explore offers
        </Link>
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-semibold transition-colors hover:bg-muted"
        >
          Go to home
        </Link>
      </div>
    </div>
  )
}
