import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthShell } from '@/components/auth/auth-shell'
import { LoginForm } from '@/components/auth/auth-forms'
import { safeNextPath } from '@/lib/validation/auth'

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to OffersLanka to see card offers matched to the cards in your wallet.',
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  const safeNext = safeNextPath(next)

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to see offers matched to your cards, saved comparisons and expiry alerts."
      footer={
        <p>
          New to OffersLanka?{' '}
          <Link href="/register" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </p>
      }
    >
      <LoginForm next={safeNext ?? undefined} />
    </AuthShell>
  )
}
