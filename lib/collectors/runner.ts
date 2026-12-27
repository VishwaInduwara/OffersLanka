import { createClient as createAdminClient } from '@supabase/supabase-js'
import { loadSourceContent, parseSourceCandidates, SourceError, type RawCandidate } from './adapters'
import { extractOffers, type ExtractedOffer } from './extract'
import { demoDataBlocked } from '@/lib/demo-data'
import { todayInColombo } from '@/lib/format'

type SupabaseAdmin = ReturnType<typeof admin>

function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Supabase service role is not configured for collection jobs')
  return createAdminClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

export type RunResult = {
  jobId: string
  status: 'succeeded' | 'failed' | 'skipped'
  stats: Record<string, number | boolean | string>
  error?: string
}

export type ScheduledSyncResult = {
  ran: number
  succeeded: number
  failed: number
  results: Array<{ source: string; status: RunResult['status']; stats?: Record<string, number | boolean | string>; error?: string }>
}

type SourceRecord = {
  id: string
  name: string
  institution: string | null
  url: string
  allowed_domain: string
  source_type: string
  permission_status: string
  is_active: boolean
  is_demo: boolean
  adapter_key: string | null
}

type OfferRow = {
  id: string
  title: string
  source_url: string | null
  status: string
  end_date: string
  merchant_id: string
  bank_id: string | null
}

const normalizeTitle = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 70)

const CATEGORY_BY_HINT: Record<string, string> = {
  'food & restaurants': 'restaurants',
  supermarket: 'groceries',
  'fashion & jewellery': 'fashion',
  healthcare: 'healthcare',
  education: 'education',
  travel: 'travel',
  auto: 'automobile',
  'mobile & electronic equipment': 'electronics',
  'furniture & appliances': 'furniture',
  'online shopping': 'online-shopping',
  leisure: 'entertainment',
  'q+ payment app offers': 'online-shopping',
}

const CATEGORY_BY_KEYWORD: Array<[RegExp, string]> = [
  [/restaurant|dining|burger|cafe|coffee|baskin|pizza|food|kitchen|sub\b/i, 'restaurants'],
  [/supermarket|grocery|groceries|keells|cargills|arpico/i, 'groceries'],
  [/hotel|resort|colombo hilton|sheraton|ramada|pullman/i, 'hotels'],
  [/fashion|clothing|apparel|jewel|watch|duty free/i, 'fashion'],
  [/health|hospital|pharmacy|medical/i, 'healthcare'],
  [/education|school|university|tuition/i, 'education'],
  [/travel|flight|airline|tour|charter/i, 'travel'],
  [/car|auto|vehicle|fuel/i, 'automobile'],
  [/electronic|mobile|phone|laptop|camera/i, 'electronics'],
  [/furniture|appliance|home/i, 'furniture'],
  [/online|app|mintpay|q\+/i, 'online-shopping'],
]

function categorySlugFor(hint: string | null | undefined, title: string): string | null {
  const byHint = hint ? CATEGORY_BY_HINT[hint.trim().toLowerCase()] : undefined
  if (byHint) return byHint
  for (const [pattern, slug] of CATEGORY_BY_KEYWORD) {
    if (pattern.test(title)) return slug
  }
  return null
}

function isEligibleOffer(offer: ExtractedOffer, merchantName: string | null, endDate: string | null, today: string): boolean {
  if (!merchantName || merchantName.trim().length < 2) return false
  const hasValue = Boolean(offer.discount_percent || offer.fixed_amount || offer.cashback_amount)
  if (!hasValue) return false
  if (!endDate || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) return false
  return endDate >= today
}

/**
 * Real sources (non-demo, approved): refresh previously verified offers from the
 * source, publish new offers that pass validation, queue anything uncertain for
 * review, and expire finished offers. If this throws, nothing is deleted or
 * unpublished — yesterday's verified offers stay live with the source marked as
 * failing so the UI can warn about freshness.
 */
async function syncRealSource(args: {
  supabase: SupabaseAdmin
  source: SourceRecord
  jobId: string
  candidates: RawCandidate[]
  offers: ExtractedOffer[]
  log: (message: string, level?: 'info' | 'warn' | 'error') => Promise<void>
}): Promise<Record<string, number | boolean | string>> {
  const { supabase, source, jobId, candidates, offers, log } = args
  const today = todayInColombo()
  const nowIso = new Date().toISOString()

  const [banksRes, categoriesRes, merchantsRes, existingRes, pendingRes] = await Promise.all([
    supabase.from('banks').select('id, name, short_name'),
    supabase.from('categories').select('id, slug'),
    supabase.from('merchants').select('id, name, category_id'),
    supabase.from('offers').select('id, title, source_url, status, end_date, merchant_id, bank_id').eq('source_id', source.id),
    supabase.from('extraction_results').select('extracted').eq('source_id', source.id).eq('status', 'pending_review'),
  ])

  const banks = (banksRes.data ?? []) as { id: string; name: string; short_name: string }[]
  const categoryIdBySlug = new Map(((categoriesRes.data ?? []) as { id: string; slug: string }[]).map((c) => [c.slug, c.id]))
  const merchantsByName = new Map(
    ((merchantsRes.data ?? []) as { id: string; name: string; category_id: string | null }[]).map((m) => [m.name.toLowerCase(), m]),
  )
  const existingOffers = (existingRes.data ?? []) as OfferRow[]
  const existingByUrl = new Map(existingOffers.filter((o) => o.source_url).map((o) => [o.source_url as string, o]))
  const existingByTitle = new Map(existingOffers.map((o) => [normalizeTitle(o.title), o]))
  const pendingTitles = new Set(
    ((pendingRes.data ?? []) as { extracted: { title?: string } }[]).map((row) => normalizeTitle(row.extracted?.title ?? '')),
  )

  const institution = source.institution ?? ''
  const bank =
    banks.find((b) => b.name.toLowerCase() === institution.toLowerCase()) ??
    banks.find((b) => institution && (institution.toLowerCase().includes(b.name.toLowerCase()) || b.name.toLowerCase().includes(institution.toLowerCase()))) ??
    null
  const bankCards = bank
    ? (((await supabase.from('card_products').select('id').eq('bank_id', bank.id).eq('is_active', true)).data ?? []) as { id: string }[])
    : []

  const candidateByTitle = new Map(candidates.map((c) => [normalizeTitle(c.title), c]))

  type Plan = {
    offer: ExtractedOffer
    candidate?: RawCandidate
    existing?: OfferRow
    sourceUrl: string | null
    merchantName: string | null
    endDate: string | null
    eligible: boolean
    merchant?: { id: string; name: string; category_id: string | null }
    categoryId: string | null
  }

  const plans: Plan[] = offers.map((offer) => {
    const candidate = candidateByTitle.get(normalizeTitle(offer.title))
    const sourceUrl = candidate?.sourceUrl ?? null
    const existing = (sourceUrl ? existingByUrl.get(sourceUrl) : undefined) ?? existingByTitle.get(normalizeTitle(offer.title))
    const merchantName = offer.merchant_name && offer.merchant_name.trim().toLowerCase() !== 'unknown merchant' ? offer.merchant_name.trim() : null
    const endDate = offer.end_date ?? existing?.end_date ?? null
    const eligible = isEligibleOffer(offer, merchantName, endDate, today)
    const categorySlug = categorySlugFor(candidate?.category, offer.title)
    return {
      offer,
      candidate,
      existing,
      sourceUrl: sourceUrl ?? existing?.source_url ?? null,
      merchantName,
      endDate,
      eligible,
      categoryId: categorySlug ? (categoryIdBySlug.get(categorySlug) ?? null) : null,
    }
  })

  // Create real merchants for names we have not seen yet (batched).
  const missingNames = [
    ...new Set(
      plans
        .filter((p) => p.eligible && p.merchantName && !merchantsByName.has(p.merchantName.toLowerCase()))
        .map((p) => p.merchantName as string),
    ),
  ]
  if (missingNames.length > 0) {
    const categoryByMerchant = new Map<string, string | null>()
    for (const plan of plans) {
      if (plan.eligible && plan.merchantName && plan.categoryId && !categoryByMerchant.get(plan.merchantName.toLowerCase())) {
        categoryByMerchant.set(plan.merchantName.toLowerCase(), plan.categoryId)
      }
    }
    const rows = missingNames.map((name, index) => ({
      slug: `${slugify(name) || 'merchant'}-${Date.now().toString(36)}-${index}`.slice(0, 80),
      name: name.slice(0, 120),
      category_id: categoryByMerchant.get(name.toLowerCase()) ?? null,
      is_demo: false,
      is_active: true,
    }))
    const { data: created, error } = await supabase.from('merchants').insert(rows).select('id, name, category_id')
    if (error) {
      await log(`Could not create merchants: ${error.message}`, 'warn')
    } else {
      for (const m of (created ?? []) as { id: string; name: string; category_id: string | null }[]) {
        merchantsByName.set(m.name.toLowerCase(), m)
      }
    }
  }
  for (const plan of plans) {
    if (plan.eligible && plan.merchantName) plan.merchant = merchantsByName.get(plan.merchantName.toLowerCase())
  }

  const toPublish = plans.filter((p) => p.eligible && p.merchant && !p.existing)
  const toUpdate = plans.filter((p) => p.eligible && p.merchant && p.existing)
  const toQueue = plans.filter((p) => !p.eligible || !p.merchant)
  const seenInRun = new Set<string>()

  let published = 0
  if (toPublish.length > 0) {
    const insertRows = toPublish.map((plan, index) => ({
      slug: `${slugify(plan.offer.title) || 'offer'}-${Date.now().toString(36)}-${index}`.slice(0, 140),
      title: plan.offer.title,
      description: plan.offer.description || null,
      merchant_id: plan.merchant!.id,
      bank_id: bank?.id ?? null,
      discount_type: plan.offer.discount_type,
      discount_percent: plan.offer.discount_percent ?? null,
      fixed_amount: plan.offer.fixed_amount ?? null,
      cashback_amount: plan.offer.cashback_amount ?? null,
      max_discount: plan.offer.max_discount ?? null,
      min_purchase: plan.offer.min_purchase ?? 0,
      start_date: today,
      end_date: plan.endDate,
      promo_code: plan.offer.promo_code ?? null,
      terms: plan.offer.terms ?? null,
      source_url: plan.sourceUrl,
      source_id: source.id,
      status: 'published',
      verification_status: 'verified',
      verified_at: nowIso,
      last_checked_at: nowIso,
      published_at: nowIso,
      is_demo: false,
      is_featured: false,
    }))
    const { data: inserted, error } = await supabase.from('offers').insert(insertRows).select('id, title')
    if (error) {
      await log(`Could not publish new offers: ${error.message}`, 'warn')
    } else {
      const insertedByTitle = new Map(((inserted ?? []) as { id: string; title: string }[]).map((row) => [normalizeTitle(row.title), row.id]))
      const cardRows: { offer_id: string; card_product_id: string }[] = []
      const categoryRows: { offer_id: string; category_id: string }[] = []
      const extractionRows: Array<Record<string, unknown>> = []
      for (const plan of toPublish) {
        const offerId = insertedByTitle.get(normalizeTitle(plan.offer.title))
        if (!offerId) continue
        published += 1
        for (const card of bankCards) cardRows.push({ offer_id: offerId, card_product_id: card.id })
        const categoryId = plan.categoryId ?? plan.merchant?.category_id ?? null
        if (categoryId) categoryRows.push({ offer_id: offerId, category_id: categoryId })
        extractionRows.push({
          source_id: source.id,
          job_id: jobId,
          offer_id: offerId,
          extracted: plan.offer,
          confidence: plan.offer.confidence,
          status: 'approved',
          reviewed_at: nowIso,
          review_notes: 'Auto-verified from the approved source',
        })
      }
      if (cardRows.length > 0) {
        const { error: cardErr } = await supabase.from('offer_cards').insert(cardRows)
        if (cardErr) await log(`Could not attach cards: ${cardErr.message}`, 'warn')
      }
      if (categoryRows.length > 0) {
        const { error: catErr } = await supabase.from('offer_categories').insert(categoryRows)
        if (catErr) await log(`Could not attach categories: ${catErr.message}`, 'warn')
      }
      if (extractionRows.length > 0) {
        const { error: exErr } = await supabase.from('extraction_results').insert(extractionRows)
        if (exErr) await log(`Could not record extraction audit: ${exErr.message}`, 'warn')
      }
    }
  }

  let updated = 0
  const updateJobs = toUpdate.map((plan) => {
    const existing = plan.existing!
    const payload: Record<string, unknown> = {
      title: plan.offer.title,
      description: plan.offer.description || null,
      merchant_id: plan.merchant!.id,
      bank_id: existing.bank_id ?? bank?.id ?? null,
      discount_type: plan.offer.discount_type,
      discount_percent: plan.offer.discount_percent ?? null,
      fixed_amount: plan.offer.fixed_amount ?? null,
      cashback_amount: plan.offer.cashback_amount ?? null,
      max_discount: plan.offer.max_discount ?? null,
      min_purchase: plan.offer.min_purchase ?? 0,
      end_date: plan.endDate,
      promo_code: plan.offer.promo_code ?? null,
      terms: plan.offer.terms ?? null,
      source_url: plan.sourceUrl,
      status: 'published',
      verification_status: 'verified',
      verified_at: nowIso,
      last_checked_at: nowIso,
    }
    if (existing.status !== 'published') payload.published_at = nowIso
    return supabase
      .from('offers')
      .update(payload)
      .eq('id', existing.id)
      .then((res) => {
        if (res.error) return { ok: false as const, error: res.error.message }
        updated += 1
        return { ok: true as const }
      })
  })
  for (let i = 0; i < updateJobs.length; i += 8) {
    const batch = await Promise.all(updateJobs.slice(i, i + 8))
    for (const result of batch) {
      if (!result.ok) await log(`Could not refresh offer: ${result.error}`, 'warn')
    }
  }

  let queued = 0
  let duplicates = 0
  const queueRows: Array<Record<string, unknown>> = []
  for (const plan of toQueue) {
    const key = normalizeTitle(plan.offer.title)
    if (pendingTitles.has(key) || seenInRun.has(key)) {
      duplicates += 1
      continue
    }
    seenInRun.add(key)
    queueRows.push({
      source_id: source.id,
      job_id: jobId,
      extracted: { ...plan.offer, sourceUrl: plan.sourceUrl },
      confidence: plan.offer.confidence,
      status: 'pending_review',
    })
  }
  if (queueRows.length > 0) {
    const { error } = await supabase.from('extraction_results').insert(queueRows)
    if (error) await log(`Could not queue extractions: ${error.message}`, 'warn')
    else queued = queueRows.length
  }

  // Expire only offers from this source whose end date has passed. Everything
  // else is kept exactly as it was.
  const { data: expiredRows } = await supabase
    .from('offers')
    .update({ status: 'expired', last_checked_at: nowIso })
    .eq('source_id', source.id)
    .eq('status', 'published')
    .lt('end_date', today)
    .select('id')
  const expired = expiredRows?.length ?? 0

  return {
    candidates: candidates.length,
    extracted: offers.length,
    published,
    updated,
    queued,
    duplicates,
    expired,
    usedAi: offers.some((o) => o.method === 'ai'),
  }
}

/**
 * Runs one collection job for an approved, active source: fetch → parse →
 * extract (AI with heuristic fallback).
 * - Demo fixture sources only queue pending_review extractions for testing.
 * - Real sources refresh previously verified offers, publish validated new
 *   offers, and queue anything uncertain for manual review.
 */
export async function runCollectionJob(sourceId: string, triggeredBy?: string | null): Promise<RunResult> {
  const supabase = admin()

  const { data: sourceData, error: sourceErr } = await supabase
    .from('source_registry')
    .select('id, name, institution, url, allowed_domain, source_type, permission_status, is_active, is_demo, adapter_key')
    .eq('id', sourceId)
    .maybeSingle()
  if (sourceErr || !sourceData) throw new SourceError('Source not found')
  const source = sourceData as SourceRecord

  const log = async (jobId: string, message: string, level: 'info' | 'warn' | 'error' = 'info') => {
    await supabase.from('collection_logs').insert({ job_id: jobId, level, message: message.slice(0, 500) })
  }

  const skip = async (reason: string) => {
    const { data: job } = await supabase
      .from('collection_jobs')
      .insert({ source_id: sourceId, status: 'skipped', started_at: new Date().toISOString(), finished_at: new Date().toISOString(), error_message: reason, triggered_by: triggeredBy ?? null })
      .select('id')
      .single()
    if (job?.id) await log(job.id, reason, 'warn')
    return { jobId: job?.id ?? '', status: 'skipped' as const, stats: {}, error: reason }
  }

  if (!source.is_active || source.permission_status !== 'approved') {
    return skip('Source is inactive or its permission is not approved')
  }
  if (source.is_demo && demoDataBlocked()) {
    return skip('Demo fixture sources are disabled in production')
  }

  const { data: jobRow, error: jobErr } = await supabase
    .from('collection_jobs')
    .insert({ source_id: sourceId, status: 'running', started_at: new Date().toISOString(), triggered_by: triggeredBy ?? null })
    .select('id')
    .single()
  if (jobErr || !jobRow) throw new Error(jobErr?.message ?? 'Could not create collection job')
  const jobId = jobRow.id as string

  try {
    await log(jobId, `Fetching ${source.is_demo ? 'demo fixture' : source.url}`)
    const content = await loadSourceContent({
      url: source.url,
      allowed_domain: source.allowed_domain,
      is_demo: Boolean(source.is_demo),
    })

    const candidates: RawCandidate[] = parseSourceCandidates(
      { url: source.url, source_type: source.source_type, adapter_key: source.adapter_key },
      content,
    )
    await log(jobId, `Parsed ${candidates.length} candidates from ${source.source_type} source`)

    if (candidates.length === 0) {
      await supabase.from('collection_jobs').update({ status: 'succeeded', finished_at: new Date().toISOString(), stats: { candidates: 0, queued: 0 } }).eq('id', jobId)
      await supabase.from('source_registry').update({ last_attempted_at: new Date().toISOString(), status: 'degraded', error_message: 'No offer blocks were found on the page' }).eq('id', sourceId)
      return { jobId, status: 'succeeded', stats: { candidates: 0, queued: 0 } }
    }

    const { offers, usedAi } = await extractOffers(candidates)

    if (source.is_demo) {
      let queued = 0
      let duplicates = 0
      for (const offer of offers.slice(0, 8)) {
        const { data: existing } = await supabase
          .from('extraction_results')
          .select('id')
          .eq('source_id', sourceId)
          .eq('status', 'pending_review')
          .contains('extracted', { title: offer.title })
          .limit(1)
        if (existing && existing.length > 0) {
          duplicates += 1
          continue
        }
        const { error } = await supabase
          .from('extraction_results')
          .insert({ source_id: sourceId, job_id: jobId, extracted: offer, confidence: offer.confidence, status: 'pending_review' })
        if (!error) queued += 1
      }

      const stats = { candidates: candidates.length, extracted: offers.length, queued, duplicates, usedAi }
      await log(jobId, `Extracted ${offers.length} fixture offers (${usedAi ? 'AI' : 'heuristic'}), queued ${queued} for review, skipped ${duplicates} duplicates`)
      await supabase.from('collection_jobs').update({ status: 'succeeded', finished_at: new Date().toISOString(), stats }).eq('id', jobId)
      await supabase
        .from('source_registry')
        .update({
          last_success_at: new Date().toISOString(),
          last_attempted_at: new Date().toISOString(),
          status: queued + duplicates > 0 ? 'healthy' : 'degraded',
          error_message: null,
        })
        .eq('id', sourceId)
      return { jobId, status: 'succeeded', stats }
    }

    const stats = await syncRealSource({
      supabase,
      source,
      jobId,
      candidates,
      offers,
      log: (message, level = 'info') => log(jobId, message, level),
    })
    const verifiedSomething = Number(stats.published ?? 0) + Number(stats.updated ?? 0) + Number(stats.queued ?? 0) + Number(stats.duplicates ?? 0) > 0
    await log(
      jobId,
      `Sync complete (${stats.usedAi ? 'AI' : 'heuristic'}): ${stats.published} published, ${stats.updated} refreshed, ${stats.queued} queued for review, ${stats.expired} expired`,
    )
    await supabase.from('collection_jobs').update({ status: 'succeeded', finished_at: new Date().toISOString(), stats }).eq('id', jobId)
    await supabase
      .from('source_registry')
      .update({
        last_success_at: new Date().toISOString(),
        last_attempted_at: new Date().toISOString(),
        status: verifiedSomething ? 'healthy' : 'degraded',
        error_message: verifiedSomething ? null : 'The source responded but no offer could be verified from it',
      })
      .eq('id', sourceId)

    return { jobId, status: 'succeeded', stats }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    // Keep previously verified offers untouched; only record the failure.
    await log(jobId, `Failed: ${message}`, 'error')
    await supabase.from('collection_jobs').update({ status: 'failed', finished_at: new Date().toISOString(), error_message: message.slice(0, 500) }).eq('id', jobId)
    await supabase.from('source_registry').update({ last_attempted_at: new Date().toISOString(), status: 'failing', error_message: message.slice(0, 500) }).eq('id', sourceId)
    return { jobId, status: 'failed', stats: {}, error: message }
  }
}

/**
 * The daily sync used by both the cron route and the admin "Sync now" button.
 * Runs every active, approved real source (demo fixtures are never part of it).
 */
export async function runScheduledCollection(triggeredBy?: string | null): Promise<ScheduledSyncResult> {
  const supabase = admin()
  const { data: sources, error } = await supabase
    .from('source_registry')
    .select('id, name')
    .eq('is_active', true)
    .eq('permission_status', 'approved')
    .eq('is_demo', false)
    .order('name')
  if (error) throw new Error(error.message)

  const results: ScheduledSyncResult['results'] = []
  for (const source of (sources ?? []) as { id: string; name: string }[]) {
    try {
      const result = await runCollectionJob(source.id, triggeredBy ?? null)
      results.push({ source: source.name, status: result.status, stats: result.stats, error: result.error })
    } catch (err) {
      results.push({ source: source.name, status: 'failed', error: err instanceof Error ? err.message : 'Unknown error' })
    }
  }

  return {
    ran: results.length,
    succeeded: results.filter((r) => r.status === 'succeeded').length,
    failed: results.filter((r) => r.status === 'failed').length,
    results,
  }
}
