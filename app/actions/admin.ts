'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { getAuthContext } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { runCollectionJob, runScheduledCollection } from '@/lib/collectors/runner'

export type AdminActionResult = { ok: true; id?: string; message?: string } | { ok: false; error: string }

const OFFER_STATUSES = ['draft', 'pending_review', 'published', 'rejected', 'expired', 'archived'] as const
const ROLES = ['merchant', 'moderator', 'admin'] as const

async function requireStaffAction() {
  const ctx = await getAuthContext()
  if (!ctx) return { ctx: null, supabase: null, error: 'Please sign in again.' as const }
  if (!ctx.isStaff) return { ctx: null, supabase: null, error: 'You do not have permission to do that.' as const }
  const supabase = await createClient()
  return { ctx, supabase, error: null }
}

const nullableNumber = z
  .union([z.number().min(0).max(10_000_000), z.null(), z.undefined()])
  .transform((v) => (v === undefined ? null : v))

const adminOfferSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(140),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must use lowercase letters, numbers and single hyphens')
    .max(140),
  description: z.string().trim().max(2000).default(''),
  merchant_id: z.string().uuid('Choose a merchant'),
  bank_id: z
    .union([z.string().uuid(), z.literal(''), z.null()])
    .transform((v) => (v ? v : null)),
  discount_type: z.enum(['percentage', 'fixed', 'cashback', 'installment']),
  discount_percent: nullableNumber,
  fixed_amount: nullableNumber,
  cashback_amount: nullableNumber,
  max_discount: nullableNumber,
  min_purchase: z.number().min(0).max(10_000_000).default(0),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  valid_weekdays: z.array(z.number().int().min(0).max(6)).min(1, 'Pick at least one day').max(7),
  online_only: z.boolean(),
  promo_code: z.union([z.string().trim().max(40), z.null()]).transform((v) => (v ? v.toUpperCase() : null)),
  terms: z.union([z.string().trim().max(2000), z.null()]),
  redemption_instructions: z.union([z.string().trim().max(2000), z.null()]),
  source_url: z
    .union([z.string().trim().url('Enter a valid URL'), z.literal(''), z.null()])
    .transform((v) => (v ? v : null)),
  status: z.enum(OFFER_STATUSES),
  verification_status: z.enum(['verified', 'unverified']),
  is_featured: z.boolean(),
  category_ids: z.array(z.string().uuid()).max(10),
  card_kinds: z.array(z.enum(['credit', 'debit', 'prepaid'])).max(3),
})

export async function saveOfferAction(input: unknown): Promise<AdminActionResult> {
  const parsed = adminOfferSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid offer details.' }
  const data = parsed.data

  if (data.end_date < data.start_date) return { ok: false, error: 'End date must be on or after the start date.' }
  if (data.discount_type === 'percentage' && !(data.discount_percent && data.discount_percent > 0)) {
    return { ok: false, error: 'Percentage offers need a discount percentage above 0.' }
  }
  if (data.discount_type === 'fixed' && !(data.fixed_amount && data.fixed_amount > 0)) {
    return { ok: false, error: 'Fixed-amount offers need a flat discount above 0.' }
  }
  if (data.discount_type === 'cashback' && !(data.discount_percent || data.cashback_amount)) {
    return { ok: false, error: 'Cashback offers need a percent or a fixed cashback amount.' }
  }

  const guard = await requireStaffAction()
  if (!guard.supabase || !guard.ctx) return { ok: false, error: guard.error }
  const { supabase, ctx } = guard

  const nowIso = new Date().toISOString()

  if (data.id) {
    const { data: existing } = await supabase
      .from('offers')
      .select('id, status, published_at, verified_at, slug')
      .eq('id', data.id)
      .maybeSingle()
    if (!existing) return { ok: false, error: 'Offer not found.' }

    const update: Record<string, unknown> = {
      title: data.title,
      slug: data.slug,
      description: data.description || null,
      merchant_id: data.merchant_id,
      bank_id: data.bank_id,
      discount_type: data.discount_type,
      discount_percent: data.discount_percent,
      fixed_amount: data.fixed_amount,
      cashback_amount: data.cashback_amount,
      max_discount: data.max_discount,
      min_purchase: data.min_purchase,
      start_date: data.start_date,
      end_date: data.end_date,
      valid_weekdays: data.valid_weekdays,
      online_only: data.online_only,
      promo_code: data.promo_code,
      terms: data.terms || null,
      redemption_instructions: data.redemption_instructions || null,
      source_url: data.source_url,
      status: data.status,
      verification_status: data.verification_status,
      is_featured: data.is_featured,
      last_checked_at: nowIso,
    }
    if (data.verification_status === 'verified' && !existing.verified_at) update.verified_at = nowIso
    if (data.status === 'published' && !existing.published_at) update.published_at = nowIso

    const { error } = await supabase.from('offers').update(update).eq('id', data.id)
    if (error) {
      console.error('[v0] admin update offer failed:', error.message)
      return { ok: false, error: error.code === '23505' ? 'That slug is already used by another offer.' : 'Could not save the offer.' }
    }
  } else {
    const { data: created, error } = await supabase
      .from('offers')
      .insert({
        title: data.title,
        slug: data.slug,
        description: data.description || null,
        merchant_id: data.merchant_id,
        bank_id: data.bank_id,
        discount_type: data.discount_type,
        discount_percent: data.discount_percent,
        fixed_amount: data.fixed_amount,
        cashback_amount: data.cashback_amount,
        max_discount: data.max_discount,
        min_purchase: data.min_purchase,
        start_date: data.start_date,
        end_date: data.end_date,
        valid_weekdays: data.valid_weekdays,
        online_only: data.online_only,
        promo_code: data.promo_code,
        terms: data.terms || null,
        redemption_instructions: data.redemption_instructions || null,
        source_url: data.source_url,
        status: data.status,
        verification_status: data.verification_status,
        is_featured: data.is_featured,
        is_demo: false,
        created_by: ctx.user.id,
        published_at: data.status === 'published' ? nowIso : null,
        verified_at: data.verification_status === 'verified' ? nowIso : null,
        last_checked_at: nowIso,
      })
      .select('id')
      .single()
    if (error || !created) {
      console.error('[v0] admin create offer failed:', error?.message)
      return { ok: false, error: error?.code === '23505' ? 'That slug is already used by another offer.' : 'Could not create the offer.' }
    }
    data.id = created.id
  }

  const offerId = data.id as string

  // Categories
  await supabase.from('offer_categories').delete().eq('offer_id', offerId)
  if (data.category_ids.length > 0) {
    const { error } = await supabase.from('offer_categories').insert(data.category_ids.map((category_id) => ({ offer_id: offerId, category_id })))
    if (error) console.error('[v0] admin offer categories failed:', error.message)
  }

  // Eligible cards: if a bank is set, attach that bank's cards (optionally filtered by kind).
  await supabase.from('offer_cards').delete().eq('offer_id', offerId)
  if (data.bank_id) {
    let cardQuery = supabase.from('card_products').select('id').eq('bank_id', data.bank_id).eq('is_active', true)
    if (data.card_kinds.length > 0) cardQuery = cardQuery.in('kind', data.card_kinds)
    const { data: cards } = await cardQuery
    if (cards && cards.length > 0) {
      const { error } = await supabase.from('offer_cards').insert(cards.map((c: { id: string }) => ({ offer_id: offerId, card_product_id: c.id })))
      if (error) console.error('[v0] admin offer cards failed:', error.message)
    }
  }

  await supabase.from('audit_logs').insert({
    actor_id: ctx.user.id,
    action: parsed.data.id && !data.id ? 'offer.create' : 'offer.update',
    entity_type: 'offer',
    entity_id: offerId,
    details: { slug: data.slug, status: data.status },
  })

  revalidatePath('/')
  revalidatePath('/explore')
  revalidatePath('/admin/offers')
  revalidatePath(`/offers/${data.slug}`)
  return { ok: true, id: offerId, message: 'Offer saved' }
}

export async function setOfferStatusAction(input: unknown): Promise<AdminActionResult> {
  const parsed = z.object({ id: z.string().uuid(), status: z.enum(OFFER_STATUSES) }).safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Invalid request.' }

  const guard = await requireStaffAction()
  if (!guard.supabase || !guard.ctx) return { ok: false, error: guard.error }
  const { supabase, ctx } = guard

  const update: Record<string, unknown> = { status: parsed.data.status, last_checked_at: new Date().toISOString() }
  if (parsed.data.status === 'published') update.published_at = new Date().toISOString()

  const { data: row, error } = await supabase.from('offers').update(update).eq('id', parsed.data.id).select('slug').single()
  if (error) {
    console.error('[v0] setOfferStatus failed:', error.message)
    return { ok: false, error: 'Could not update the offer status.' }
  }

  await supabase.from('audit_logs').insert({
    actor_id: ctx.user.id,
    action: `offer.${parsed.data.status}`,
    entity_type: 'offer',
    entity_id: parsed.data.id,
    details: { slug: row?.slug },
  })

  revalidatePath('/admin/offers')
  revalidatePath('/explore')
  revalidatePath('/')
  if (row?.slug) revalidatePath(`/offers/${row.slug}`)
  return { ok: true, message: `Offer marked as ${parsed.data.status.replace('_', ' ')}` }
}

export async function resolveReportAction(input: unknown): Promise<AdminActionResult> {
  const parsed = z.object({ id: z.string().uuid(), status: z.enum(['resolved', 'dismissed']) }).safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Invalid request.' }

  const guard = await requireStaffAction()
  if (!guard.supabase || !guard.ctx) return { ok: false, error: guard.error }
  const { supabase, ctx } = guard

  const { error } = await supabase
    .from('offer_reports')
    .update({ status: parsed.data.status, resolved_at: new Date().toISOString() })
    .eq('id', parsed.data.id)
  if (error) return { ok: false, error: 'Could not update the report.' }

  await supabase.from('audit_logs').insert({ actor_id: ctx.user.id, action: `report.${parsed.data.status}`, entity_type: 'offer_report', entity_id: parsed.data.id })
  revalidatePath('/admin/reports')
  revalidatePath('/admin')
  return { ok: true }
}

export async function toggleSourceAction(input: unknown): Promise<AdminActionResult> {
  const parsed = z.object({ id: z.string().uuid(), is_active: z.boolean() }).safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Invalid request.' }

  const guard = await requireStaffAction()
  if (!guard.supabase || !guard.ctx) return { ok: false, error: guard.error }
  const { supabase, ctx } = guard

  const { data: source } = await supabase.from('source_registry').select('permission_status').eq('id', parsed.data.id).maybeSingle()
  if (!source) return { ok: false, error: 'Source not found.' }
  if (parsed.data.is_active && source.permission_status !== 'approved') {
    return { ok: false, error: 'Only sources with approved permission can be activated.' }
  }

  const { error } = await supabase.from('source_registry').update({ is_active: parsed.data.is_active }).eq('id', parsed.data.id)
  if (error) return { ok: false, error: 'Could not update the source.' }

  await supabase.from('audit_logs').insert({ actor_id: ctx.user.id, action: parsed.data.is_active ? 'source.activate' : 'source.deactivate', entity_type: 'source', entity_id: parsed.data.id })
  revalidatePath('/admin/sources')
  return { ok: true, message: parsed.data.is_active ? 'Source activated' : 'Source paused' }
}

export async function runSourceAction(input: unknown): Promise<AdminActionResult> {
  const parsed = z.object({ id: z.string().uuid() }).safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Invalid request.' }

  const guard = await requireStaffAction()
  if (!guard.ctx) return { ok: false, error: guard.error }

  try {
    const result = await runCollectionJob(parsed.data.id, guard.ctx.user.id)
    revalidatePath('/admin/sources')
    if (result.status === 'failed') return { ok: false, error: result.error ?? 'Collection job failed.' }
    if (result.status === 'skipped') return { ok: false, error: result.error ?? 'Source was skipped.' }
    return { ok: true, message: `Job finished: ${result.stats.queued ?? 0} offer(s) queued for review` }
  } catch (error) {
    console.error('[v0] runSourceAction failed:', error instanceof Error ? error.message : String(error))
    return { ok: false, error: 'Could not run the collection job.' }
  }
}

/** Runs the same daily sync as the cron job for administrators, on demand. */
export async function syncAllSourcesAction(): Promise<AdminActionResult> {
  const guard = await requireStaffAction()
  if (!guard.supabase || !guard.ctx) return { ok: false, error: guard.error }
  if (!guard.ctx.isAdmin) return { ok: false, error: 'Only administrators can run the full sync.' }

  try {
    const summary = await runScheduledCollection(guard.ctx.user.id)
    await guard.supabase.from('audit_logs').insert({
      actor_id: guard.ctx.user.id,
      action: 'source.sync_all',
      entity_type: 'source_registry',
      details: { ran: summary.ran, succeeded: summary.succeeded, failed: summary.failed },
    })

    revalidatePath('/', 'layout')
    revalidatePath('/admin/sources')

    if (summary.ran === 0) return { ok: false, error: 'No active, approved real sources are configured yet.' }

    const totals = summary.results.reduce(
      (acc, result) => {
        acc.published += Number(result.stats?.published ?? 0)
        acc.updated += Number(result.stats?.updated ?? 0)
        acc.queued += Number(result.stats?.queued ?? 0)
        acc.expired += Number(result.stats?.expired ?? 0)
        return acc
      },
      { published: 0, updated: 0, queued: 0, expired: 0 },
    )
    const failedNote = summary.failed > 0 ? ` · ${summary.failed} failed (previous offers kept)` : ''
    if (summary.failed === summary.ran) {
      const firstError = summary.results.find((r) => r.status === 'failed')?.error
      return { ok: false, error: `Sync failed — previous verified offers were kept.${firstError ? ` ${firstError}` : ''}` }
    }
    return {
      ok: true,
      message: `Sync finished: ${totals.published} new, ${totals.updated} refreshed, ${totals.queued} queued for review${totals.expired ? `, ${totals.expired} expired` : ''}${failedNote}`,
    }
  } catch (error) {
    console.error('[v0] syncAllSourcesAction failed:', error instanceof Error ? error.message : String(error))
    return { ok: false, error: 'Could not run the sync.' }
  }
}

export async function reviewExtractionAction(input: unknown): Promise<AdminActionResult> {
  const parsed = z.object({ id: z.string().uuid(), decision: z.enum(['approve', 'reject']) }).safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Invalid request.' }

  const guard = await requireStaffAction()
  if (!guard.supabase || !guard.ctx) return { ok: false, error: guard.error }
  const { supabase, ctx } = guard

  const { data: row } = await supabase
    .from('extraction_results')
    .select('id, status, source_id, extracted, job_id')
    .eq('id', parsed.data.id)
    .maybeSingle()
  if (!row) return { ok: false, error: 'Extraction not found.' }
  if (row.status !== 'pending_review') return { ok: false, error: 'This extraction was already reviewed.' }

  if (parsed.data.decision === 'reject') {
    await supabase
      .from('extraction_results')
      .update({ status: 'rejected', reviewed_by: ctx.user.id, reviewed_at: new Date().toISOString() })
      .eq('id', row.id)
    await supabase.from('audit_logs').insert({ actor_id: ctx.user.id, action: 'extraction.reject', entity_type: 'extraction_result', entity_id: row.id })
    revalidatePath('/admin/sources')
    return { ok: true, message: 'Extraction rejected' }
  }

  const extracted = row.extracted as {
    title?: string
    description?: string
    merchant_name?: string
    bank_name?: string | null
    discount_type?: string
    discount_percent?: number | null
    fixed_amount?: number | null
    cashback_amount?: number | null
    max_discount?: number | null
    min_purchase?: number | null
    end_date?: string | null
    promo_code?: string | null
    terms?: string | null
    sourceUrl?: string | null
  }

  if (!extracted?.title || !extracted?.merchant_name) return { ok: false, error: 'Extraction is missing a title or merchant.' }

  // Resolve merchant by name (case-insensitive), create an inactive demo merchant if unknown.
  const { data: merchants } = await supabase.from('merchants').select('id, name, category_id')
  let merchant = (merchants ?? []).find((m: { name: string }) => m.name.toLowerCase() === extracted.merchant_name!.toLowerCase())
  if (!merchant) {
    const slug = extracted.merchant_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 80)
    const { data: created } = await supabase.from('merchants').insert({ name: extracted.merchant_name, slug: `${slug}-${Date.now().toString(36)}`, is_demo: true, is_active: false }).select('id, name, category_id').single()
    if (!created) return { ok: false, error: 'Could not resolve the merchant for this extraction.' }
    merchant = created
  }

  let bankId: string | null = null
  if (extracted.bank_name) {
    const { data: banks } = await supabase.from('banks').select('id, name, short_name')
    const bank = (banks ?? []).find((b: { name: string; short_name: string }) =>
      b.name.toLowerCase().includes(extracted.bank_name!.toLowerCase()) || extracted.bank_name!.toLowerCase().includes(b.short_name.toLowerCase()),
    )
    bankId = bank?.id ?? null
  }

  const today = new Date().toISOString().slice(0, 10)
  const endDate = extracted.end_date && extracted.end_date >= today ? extracted.end_date : new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10)
  const slugBase = extracted.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 80)

  const { data: created, error } = await supabase
    .from('offers')
    .insert({
      slug: `${slugBase}-${Date.now().toString(36)}`.slice(0, 140),
      title: extracted.title,
      description: extracted.description || null,
      merchant_id: merchant.id,
      bank_id: bankId,
      discount_type: ['percentage', 'fixed', 'cashback', 'installment'].includes(extracted.discount_type ?? '') ? extracted.discount_type : 'percentage',
      discount_percent: extracted.discount_percent ?? null,
      fixed_amount: extracted.fixed_amount ?? null,
      cashback_amount: extracted.cashback_amount ?? null,
      max_discount: extracted.max_discount ?? null,
      min_purchase: extracted.min_purchase ?? 0,
      start_date: today,
      end_date: endDate,
      promo_code: extracted.promo_code ?? null,
      terms: extracted.terms ?? null,
      source_url: extracted.sourceUrl ?? null,
      status: 'pending_review',
      verification_status: 'unverified',
      is_demo: true,
      created_by: ctx.user.id,
    })
    .select('id')
    .single()

  if (error || !created) {
    console.error('[v0] approve extraction failed:', error?.message)
    return { ok: false, error: 'Could not create an offer from this extraction.' }
  }

  if (merchant.category_id) {
    await supabase.from('offer_categories').insert({ offer_id: created.id, category_id: merchant.category_id })
  }
  if (bankId) {
    const { data: cards } = await supabase.from('card_products').select('id').eq('bank_id', bankId).eq('is_active', true)
    if (cards && cards.length > 0) {
      await supabase.from('offer_cards').insert(cards.map((c: { id: string }) => ({ offer_id: created.id, card_product_id: c.id })))
    }
  }

  await supabase
    .from('extraction_results')
    .update({ status: 'approved', offer_id: created.id, reviewed_by: ctx.user.id, reviewed_at: new Date().toISOString() })
    .eq('id', row.id)
  await supabase.from('audit_logs').insert({ actor_id: ctx.user.id, action: 'extraction.approve', entity_type: 'offer', entity_id: created.id, details: { extraction_id: row.id } })
  revalidatePath('/admin/sources')
  revalidatePath('/admin/offers')
  return { ok: true, id: created.id, message: 'Offer created as pending review' }
}

export async function setUserRoleAction(input: unknown): Promise<AdminActionResult> {
  const parsed = z
    .object({ userId: z.string().uuid(), role: z.enum(ROLES), action: z.enum(['grant', 'revoke']) })
    .safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Invalid request.' }

  const guard = await requireStaffAction()
  if (!guard.supabase || !guard.ctx) return { ok: false, error: guard.error }
  if (!guard.ctx.isAdmin) return { ok: false, error: 'Only admins can change roles.' }
  const { supabase, ctx } = guard

  if (parsed.data.userId === ctx.user.id && parsed.data.role === 'admin' && parsed.data.action === 'revoke') {
    return { ok: false, error: 'You cannot remove your own admin role.' }
  }

  if (parsed.data.action === 'grant') {
    const { error } = await supabase.from('user_roles').upsert({ user_id: parsed.data.userId, role: parsed.data.role }, { onConflict: 'user_id,role' })
    if (error) return { ok: false, error: 'Could not grant the role.' }
  } else {
    const { error } = await supabase.from('user_roles').delete().eq('user_id', parsed.data.userId).eq('role', parsed.data.role)
    if (error) return { ok: false, error: 'Could not revoke the role.' }
  }

  await supabase.from('audit_logs').insert({
    actor_id: ctx.user.id,
    action: `role.${parsed.data.action}`,
    entity_type: 'user',
    entity_id: parsed.data.userId,
    details: { role: parsed.data.role },
  })
  revalidatePath('/admin/users')
  return { ok: true, message: `Role ${parsed.data.action === 'grant' ? 'granted' : 'revoked'}` }
}

