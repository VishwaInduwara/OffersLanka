import type { Metadata } from 'next'
import Link from 'next/link'
import { AlertTriangle } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Sign-in link problem',
  robots: { index: false, follow: false },
}

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>
}) {
  const { reason } = await searchParams

  return (
    <div className="page-container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-warning-soft text-warning">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-bold">That link didn&apos;t work</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        Sign-in links can only be used once and expire after a short time. Request a fresh link or sign in with your
        password instead.
      </p>
      {reason && (
        <p className="mt-3 max-w-md rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
          Detail: {reason}
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Link
          href="/forgot-password"
          className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Send a new link
        </Link>
        <Link
          href="/login"
          className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-semibold transition-colors hover:bg-muted"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  )
}
