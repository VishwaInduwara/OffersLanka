import { createClient } from '@/lib/supabase/server'
import { todayInColombo } from '@/lib/format'
import type { CollectionJobRow, OfferStatus, ReportRow, SourceRow } from '@/types'

export type AdminOfferRow = {
  id: string
  slug: string
  title: string
  status: OfferStatus
  verification_status: 'verified' | 'unverified'
  discount_type: string
  discount_percent: number | null
  fixed_amount: number | null
  cashback_amount: number | null
  start_date: string
  end_date: string
  is_demo: boolean
  is_featured: boolean
  updated_at: string
  merchant: { name: string } | null
  bank: { short_name: string } | null
}

export async function getAdminStats() {
  const supabase = await createClient()
  const today = todayInColombo()
  const [offers, statusRows, reports, users, sources] = await Promise.all([
    supabase.from('offers').select('id', { count: 'exact', head: true }),
    supabase.from('offers').select('status, end_date, verification_status'),
    supabase.from('offer_reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('source_registry').select('id, is_active, status'),
  ])

  const rows = (statusRows.data ?? []) as { status: OfferStatus; end_date: string; verification_status: string }[]
  const live = rows.filter((r) => r.status === 'published' && r.end_date >= today).length
  const pending = rows.filter((r) => r.status === 'pending_review').length
  const expired = rows.filter((r) => r.end_date < today).length
  const unverified = rows.filter((r) => r.verification_status !== 'verified').length
  const sourceRows = (sources.data ?? []) as { is_active: boolean; status: string }[]

  return {
    totalOffers: offers.count ?? 0,
    liveOffers: live,
    pendingOffers: pending,
    expiredOffers: expired,
    unverifiedOffers: unverified,
    openReports: reports.count ?? 0,
    users: users.count ?? 0,
    activeSources: sourceRows.filter((s) => s.is_active).length,
    failingSources: sourceRows.filter((s) => s.status === 'failing').length,
  }
}

export async function listAdminOffers(options: { status?: OfferStatus | 'all'; q?: string; limit?: number } = {}): Promise<AdminOfferRow[]> {
  const supabase = await createClient()
  let query = supabase
    .from('offers')
    .select(
      'id, slug, title, status, verification_status, discount_type, discount_percent, fixed_amount, cashback_amount, start_date, end_date, is_demo, is_featured, updated_at, merchant:merchants(name), bank:banks(short_name)',
    )
    .order('updated_at', { ascending: false })
    .limit(options.limit ?? 100)

  if (options.status && options.status !== 'all') query = query.eq('status', options.status)
  if (options.q) query = query.ilike('title', `%${options.q.replace(/[%_]/g, '\\$&')}%`)

  const { data, error } = await query
  if (error) {
    console.error('[v0] listAdminOffers failed:', error.message)
    return []
  }
  return (data ?? []) as unknown as AdminOfferRow[]
}

export async function getAdminOffer(id: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('offers')
    .select(
      'id, slug, title, description, merchant_id, bank_id, discount_type, discount_percent, fixed_amount, cashback_amount, max_discount, min_purchase, start_date, end_date, valid_weekdays, online_only, promo_code, terms, redemption_instructions, source_url, status, verification_status, is_featured, offer_categories(category_id), offer_cards(card_product_id, card_products(kind))',
    )
    .eq('id', id)
    .maybeSingle()
  return data as (Record<string, unknown> & { id: string }) | null
}

export async function listReports(status: 'open' | 'resolved' | 'dismissed' | 'all' = 'open'): Promise<ReportRow[]> {
  const supabase = await createClient()
  let query = supabase
    .from('offer_reports')
    .select('id, offer_id, reason, details, status, created_at, offer:offers(slug, title)')
    .order('created_at', { ascending: false })
    .limit(100)
  if (status !== 'all') query = query.eq('status', status)
  const { data, error } = await query
  if (error) {
    console.error('[v0] listReports failed:', error.message)
    return []
  }
  return (data ?? []) as unknown as ReportRow[]
}

export async function listSources(): Promise<SourceRow[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('source_registry')
    .select('id, name, institution, url, allowed_domain, source_type, permission_status, collection_method, adapter_key, schedule, is_active, last_success_at, last_attempted_at, status, error_message, is_demo')
    .order('name')
  return (data ?? []) as SourceRow[]
}

export async function listJobs(limit = 15): Promise<CollectionJobRow[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('collection_jobs')
    .select('id, source_id, status, started_at, finished_at, stats, error_message, created_at, source:source_registry(name)')
    .order('created_at', { ascending: false })
    .limit(limit)
  return (data ?? []) as unknown as CollectionJobRow[]
}

export type ExtractionRow = {
  id: string
  status: 'pending_review' | 'approved' | 'rejected'
  confidence: number | null
  extracted: Record<string, unknown>
  created_at: string
  source: { name: string } | null
  offer_id: string | null
}

export async function listExtractions(status: ExtractionRow['status'] = 'pending_review', limit = 20): Promise<ExtractionRow[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('extraction_results')
    .select('id, status, confidence, extracted, created_at, offer_id, source:source_registry(name)')
    .eq('status', status)
    .order('created_at', { ascending: false })
    .limit(limit)
  return (data ?? []) as unknown as ExtractionRow[]
}

export type AdminUserRow = {
  id: string
  display_name: string | null
  preferred_language: string
  onboarding_completed: boolean
  created_at: string
  roles: string[]
}

export async function listUsers(): Promise<AdminUserRow[]> {
  const supabase = await createClient()
  const [profiles, roles] = await Promise.all([
    supabase.from('profiles').select('id, display_name, preferred_language, onboarding_completed, created_at').order('created_at', { ascending: false }).limit(100),
    supabase.from('user_roles').select('user_id, role'),
  ])
  const rolesByUser = new Map<string, string[]>()
  for (const r of (roles.data ?? []) as { user_id: string; role: string }[]) {
    const list = rolesByUser.get(r.user_id) ?? []
    list.push(r.role)
    rolesByUser.set(r.user_id, list)
  }
  return ((profiles.data ?? []) as Omit<AdminUserRow, 'roles'>[]).map((p) => ({ ...p, roles: rolesByUser.get(p.id) ?? [] }))
}
