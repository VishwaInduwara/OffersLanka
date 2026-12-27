import { createClient as createAdminClient } from '@supabase/supabase-js'
import { loadSourceContent, parseHtmlOffers, parseJsonOffers, SourceError, type RawCandidate } from './adapters'
import { extractOffers } from './extract'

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

/**
 * Runs one collection job for an approved, active source: fetch → parse →
 * extract (AI with heuristic fallback) → queue extraction_results for review.
 * Never publishes offers automatically.
 */
export async function runCollectionJob(sourceId: string, triggeredBy?: string | null): Promise<RunResult> {
  const supabase = admin()

  const { data: source, error: sourceErr } = await supabase
    .from('source_registry')
    .select('id, name, url, allowed_domain, source_type, permission_status, is_active, is_demo')
    .eq('id', sourceId)
    .maybeSingle()
  if (sourceErr || !source) throw new SourceError('Source not found')

  const log = async (jobId: string, message: string, level: 'info' | 'warn' | 'error' = 'info') => {
    await supabase.from('collection_logs').insert({ job_id: jobId, level, message: message.slice(0, 500) })
  }

  if (!source.is_active || source.permission_status !== 'approved') {
    const reason = 'Source is inactive or its permission is not approved'
    const { data: job } = await supabase
      .from('collection_jobs')
      .insert({ source_id: sourceId, status: 'skipped', started_at: new Date().toISOString(), finished_at: new Date().toISOString(), error_message: reason, triggered_by: triggeredBy ?? null })
      .select('id')
      .single()
    if (job?.id) await log(job.id, reason, 'warn')
    return { jobId: job?.id ?? '', status: 'skipped', stats: {}, error: reason }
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

    const candidates: RawCandidate[] =
      source.source_type === 'json' || source.source_type === 'api' ? parseJsonOffers(content) : parseHtmlOffers(content)
    await log(jobId, `Parsed ${candidates.length} candidates from ${source.source_type} source`)

    if (candidates.length === 0) {
      await supabase.from('collection_jobs').update({ status: 'succeeded', finished_at: new Date().toISOString(), stats: { candidates: 0, queued: 0 } }).eq('id', jobId)
      await supabase.from('source_registry').update({ last_success_at: new Date().toISOString(), last_attempted_at: new Date().toISOString(), status: 'degraded', error_message: 'No offer blocks were found on the page' }).eq('id', sourceId)
      return { jobId, status: 'succeeded', stats: { candidates: 0, queued: 0 } }
    }

    const { offers, usedAi } = await extractOffers(candidates.slice(0, 8))
    let queued = 0
    let duplicates = 0
    for (const offer of offers) {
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
    await log(jobId, `Extracted ${offers.length} offers (${usedAi ? 'AI' : 'heuristic'}), queued ${queued} for review, skipped ${duplicates} duplicates`)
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
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    await log(jobId, `Failed: ${message}`, 'error')
    await supabase.from('collection_jobs').update({ status: 'failed', finished_at: new Date().toISOString(), error_message: message.slice(0, 500) }).eq('id', jobId)
    await supabase.from('source_registry').update({ last_attempted_at: new Date().toISOString(), status: 'failing', error_message: message.slice(0, 500) }).eq('id', sourceId)
    return { jobId, status: 'failed', stats: {}, error: message }
  }
}
