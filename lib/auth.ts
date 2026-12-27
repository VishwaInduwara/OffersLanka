import { redirect } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

export type Profile = {
  id: string
  display_name: string | null
  preferred_language: 'en' | 'si' | 'ta'
  city_id: string | null
  district_id: string | null
  onboarding_completed: boolean
}

export type AuthContext = {
  user: User
  profile: Profile | null
  roles: string[]
  isAdmin: boolean
  isStaff: boolean
}

export async function getCurrentUser(): Promise<User | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user ?? null
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, display_name, preferred_language, city_id, district_id, onboarding_completed')
      .eq('id', user.id)
      .maybeSingle(),
    supabase.from('user_roles').select('role').eq('user_id', user.id),
  ])

  const roles = (roleRows ?? []).map((r: { role: string }) => r.role)
  return {
    user,
    profile: (profile as Profile | null) ?? null,
    roles,
    isAdmin: roles.includes('admin'),
    isStaff: roles.includes('admin') || roles.includes('moderator'),
  }
}

export async function requireUser(nextPath?: string): Promise<AuthContext> {
  const ctx = await getAuthContext()
  if (!ctx) {
    redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login')
  }
  return ctx
}

export async function requireStaff(): Promise<AuthContext> {
  const ctx = await requireUser()
  if (!ctx.isStaff) {
    redirect('/dashboard?error=forbidden')
  }
  return ctx
}
