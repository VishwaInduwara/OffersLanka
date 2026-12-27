import { z } from 'zod'

// Regex-based email check behaves identically across zod versions and rejects whitespace.
export const emailField = z
  .string()
  .trim()
  .min(3, 'Enter your email address')
  .max(254, 'Email address is too long')
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email address')

export const passwordField = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be 72 characters or fewer')

export const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password').max(200, 'Password is too long'),
})

export const signUpSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters')
    .max(60, 'Display name must be 60 characters or fewer'),
  email: emailField,
  password: passwordField,
})

export const forgotPasswordSchema = z.object({ email: emailField })

export const resetPasswordSchema = z.object({ password: passwordField })

export type AuthFormState = {
  status: 'idle' | 'error' | 'success'
  message?: string
  fieldErrors?: Record<string, string>
}

export const AUTH_IDLE: AuthFormState = { status: 'idle' }

export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const output: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form')
    if (!output[key]) output[key] = issue.message
  }
  return output
}

/** Only allow same-app relative redirect targets. */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next) return null
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return null
  return next
}
