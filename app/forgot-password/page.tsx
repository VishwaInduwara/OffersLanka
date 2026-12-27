import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthShell } from '@/components/auth/auth-shell'
import { ForgotForm } from '@/components/auth/auth-forms'

export const metadata: Metadata = {
  title: 'Forgot password',
  description: 'Request a password reset link for your OffersLanka account.',
  robots: { index: false },
}

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Reset your password"
      description="Enter the email you signed up with and we will send you a one-time reset link."
      footer={
        <p>
          Remembered it?{' '}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Back to sign in
          </Link>
        </p>
      }
    >
      <ForgotForm />
    </AuthShell>
  )
}
