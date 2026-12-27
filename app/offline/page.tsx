import type { Metadata } from 'next'
import Link from 'next/link'
import { WifiOff } from 'lucide-react'

export const metadata: Metadata = {
  title: 'You are offline',
  robots: { index: false },
}

export default function OfflinePage() {
  return (
    <div className="page-container flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <WifiOff className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-bold">You&apos;re offline</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        OffersLanka needs a connection to show live offers. Reconnect and try again — your saved offers will still be
        there.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        Try again
      </Link>
    </div>
  )
}
