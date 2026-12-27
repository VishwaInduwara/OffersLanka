import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthShell } from '@/components/auth/auth-shell'
import { ResetForm } from '@/components/auth/auth-forms'
import { getCurrentUser } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Choose a new password',
  robots: { index: false },
}

export default async function ResetPasswordPage() {
  // The reset link must be exchanged for a session first (via /auth/callback?next=/reset-password).
  const user = await getCurrentUser()
  if (!user) redirect('/forgot-password')

  return (
    <AuthShell
      title="Choose a new password"
      description={`You are resetting the password for ${user.email ?? 'your account'}.`}
    >
      <ResetForm />
    </AuthShell>
  )
}
