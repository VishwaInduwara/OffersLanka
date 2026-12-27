'use client'

import { useActionState, useState } from 'react'
import Link from 'next/link'
import { AlertCircle, CheckCircle2, Loader2, MailCheck } from 'lucide-react'
import {
  forgotPasswordAction,
  resetPasswordAction,
  signInAction,
  signUpAction,
} from '@/app/actions/auth'
import { AUTH_IDLE, type AuthFormState } from '@/lib/validation/auth'
import { cn } from '@/lib/utils'

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground shadow-sm transition-colors outline-none placeholder:text-muted-foreground focus:border-primary/60 focus:ring-2 focus:ring-primary/20 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-destructive/20'

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1.5 text-xs font-medium text-destructive">
      {message}
    </p>
  )
}

function FormAlert({ tone, children }: { tone: 'error' | 'success'; children: React.ReactNode }) {
  const Icon = tone === 'error' ? AlertCircle : CheckCircle2
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed',
        tone === 'error' ? 'border-destructive/30 bg-destructive-soft text-destructive' : 'border-savings/30 bg-savings-soft text-savings-foreground',
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  )
}

function SubmitButton({ pending, children, pendingLabel }: { pending: boolean; children: string; pendingLabel: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-70"
    >
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {pending ? pendingLabel : children}
    </button>
  )
}

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(signInAction, AUTH_IDLE)
  const fe = state.fieldErrors ?? {}

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      {state.status === 'error' && state.message && <FormAlert tone="error">{state.message}</FormAlert>}

      <div>
        <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium">
          Email
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(fe.email)}
          aria-describedby={fe.email ? 'login-email-error' : undefined}
          className={inputClass}
          placeholder="you@example.lk"
        />
        <FieldError id="login-email-error" message={fe.email} />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="login-password" className="text-sm font-medium">
            Password
          </label>
          <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(fe.password)}
          aria-describedby={fe.password ? 'login-password-error' : undefined}
          className={inputClass}
          placeholder="Your password"
        />
        <FieldError id="login-password-error" message={fe.password} />
      </div>

      <SubmitButton pending={pending} pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  )
}

export function RegisterForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(signUpAction, AUTH_IDLE)
  const [email, setEmail] = useState('')
  const fe = state.fieldErrors ?? {}

  if (state.status === 'success' && state.message === 'check-email') {
    return (
      <div className="rounded-2xl border border-border bg-muted/50 p-6 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <MailCheck className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-lg font-bold">Check your inbox</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          We sent a confirmation link{email ? ` to ${email}` : ''}. Open it on this device to activate your account — if
          you don&apos;t see it in a few minutes, check your spam folder.
        </p>
        <Link href="/login" className="mt-5 inline-flex text-sm font-semibold text-primary hover:underline">
          Back to sign in
        </Link>
      </div>
    )
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.status === 'error' && state.message && <FormAlert tone="error">{state.message}</FormAlert>}

      <div>
        <label htmlFor="register-name" className="mb-1.5 block text-sm font-medium">
          Display name
        </label>
        <input
          id="register-name"
          name="display_name"
          type="text"
          autoComplete="name"
          required
          aria-invalid={Boolean(fe.display_name)}
          aria-describedby={fe.display_name ? 'register-name-error' : undefined}
          className={inputClass}
          placeholder="How should we greet you?"
        />
        <FieldError id="register-name-error" message={fe.display_name} />
      </div>

      <div>
        <label htmlFor="register-email" className="mb-1.5 block text-sm font-medium">
          Email
        </label>
        <input
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(fe.email)}
          aria-describedby={fe.email ? 'register-email-error' : undefined}
          className={inputClass}
          placeholder="you@example.lk"
        />
        <FieldError id="register-email-error" message={fe.email} />
      </div>

      <div>
        <label htmlFor="register-password" className="mb-1.5 block text-sm font-medium">
          Password
        </label>
        <input
          id="register-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          aria-invalid={Boolean(fe.password)}
          aria-describedby={fe.password ? 'register-password-error' : 'register-password-hint'}
          className={inputClass}
          placeholder="At least 8 characters"
        />
        {fe.password ? (
          <FieldError id="register-password-error" message={fe.password} />
        ) : (
          <p id="register-password-hint" className="mt-1.5 text-xs text-muted-foreground">
            Use at least 8 characters. Never reuse your banking password.
          </p>
        )}
      </div>

      <SubmitButton pending={pending} pendingLabel="Creating account…">
        Create account
      </SubmitButton>

      <p className="text-xs leading-relaxed text-muted-foreground">
        By creating an account you agree to our{' '}
        <Link href="/terms" className="font-medium text-primary hover:underline">
          terms
        </Link>{' '}
        and{' '}
        <Link href="/privacy" className="font-medium text-primary hover:underline">
          privacy policy
        </Link>
        .
      </p>
    </form>
  )
}

export function ForgotForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(forgotPasswordAction, AUTH_IDLE)
  const fe = state.fieldErrors ?? {}

  if (state.status === 'success' && state.message === 'reset-sent') {
    return (
      <div className="space-y-4">
        <FormAlert tone="success">
          If an account exists for that email address, a password reset link is on its way. The link can be used once.
        </FormAlert>
        <Link href="/login" className="inline-flex text-sm font-semibold text-primary hover:underline">
          Back to sign in
        </Link>
      </div>
    )
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.status === 'error' && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <div>
        <label htmlFor="forgot-email" className="mb-1.5 block text-sm font-medium">
          Email
        </label>
        <input
          id="forgot-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(fe.email)}
          aria-describedby={fe.email ? 'forgot-email-error' : undefined}
          className={inputClass}
          placeholder="you@example.lk"
        />
        <FieldError id="forgot-email-error" message={fe.email} />
      </div>
      <SubmitButton pending={pending} pendingLabel="Sending link…">
        Send reset link
      </SubmitButton>
    </form>
  )
}

export function ResetForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(resetPasswordAction, AUTH_IDLE)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const fe = state.fieldErrors ?? {}

  return (
    <form
      action={formAction}
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        const form = e.currentTarget
        const password = (form.elements.namedItem('password') as HTMLInputElement).value
        const confirm = (form.elements.namedItem('confirm') as HTMLInputElement).value
        if (password !== confirm) {
          e.preventDefault()
          setConfirmError('Passwords do not match.')
          return
        }
        setConfirmError(null)
      }}
    >
      {state.status === 'error' && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <div>
        <label htmlFor="reset-password" className="mb-1.5 block text-sm font-medium">
          New password
        </label>
        <input
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          aria-invalid={Boolean(fe.password)}
          aria-describedby={fe.password ? 'reset-password-error' : 'reset-password-hint'}
          className={inputClass}
          placeholder="At least 8 characters"
        />
        {fe.password ? (
          <FieldError id="reset-password-error" message={fe.password} />
        ) : (
          <p id="reset-password-hint" className="mt-1.5 text-xs text-muted-foreground">
            Use at least 8 characters.
          </p>
        )}
      </div>
      <div>
        <label htmlFor="reset-confirm" className="mb-1.5 block text-sm font-medium">
          Confirm new password
        </label>
        <input
          id="reset-confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          aria-invalid={Boolean(confirmError)}
          aria-describedby={confirmError ? 'reset-confirm-error' : undefined}
          className={inputClass}
          placeholder="Repeat the password"
        />
        <FieldError id="reset-confirm-error" message={confirmError ?? undefined} />
      </div>
      <SubmitButton pending={pending} pendingLabel="Updating password…">
        Update password
      </SubmitButton>
    </form>
  )
}
