import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthShell } from '@/components/auth/auth-shell'
import { RegisterForm } from '@/components/auth/auth-forms'

export const metadata: Metadata = {
  title: 'Create account',
  description: 'Create a free OffersLanka account and find the card offers you already qualify for.',
}

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your account"
      description="Add your cards once, and we will match offers you already qualify for — no card numbers needed."
      footer={
        <p>
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthShell>
  )
}
