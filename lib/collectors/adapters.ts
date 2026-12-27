import * as cheerio from 'cheerio'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

/**
 * Safe source fetching. Only https URLs on the source's registered domain are
 * allowed, redirects are refused, responses are size- and time-bounded, and
 * demo sources are served from local fixture files instead of the network.
 */
export const MAX_SOURCE_BYTES = 1536 * 1024
export const FETCH_TIMEOUT_MS = 8000

export class SourceError extends Error {}

export function assertAllowedUrl(rawUrl: string, allowedDomain: string): URL {
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    throw new SourceError('Source URL is not a valid URL')
  }
  if (url.protocol !== 'https:') throw new SourceError('Only https source URLs are allowed')
  const host = url.hostname.toLowerCase()
  const domain = allowedDomain.toLowerCase().replace(/^\.+/, '')
  if (!domain || (host !== domain && !host.endsWith(`.${domain}`))) {
    throw new SourceError(`Host ${host} is not on the registered domain ${domain}`)
  }
  return url
}

export async function loadSourceContent(source: { url: string; allowed_domain: string; is_demo: boolean }): Promise<string> {
  if (source.is_demo) {
    const file = path.basename(new URL(source.url).pathname)
    const fixturePath = path.join(process.cwd(), 'lib', 'collectors', 'fixtures', file)
    const content = await readFile(fixturePath, 'utf8')
    return content.slice(0, MAX_SOURCE_BYTES)
  }

  const url = assertAllowedUrl(source.url, source.allowed_domain)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    const res = await fetch(url, {
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        // Some bank CDNs reject non-browser user agents. Override via env to identify your own crawler.
        'user-agent':
          process.env.COLLECTOR_USER_AGENT ??
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
        accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
        'accept-language': 'en-LK,en;q=0.9',
      },
    })
    if (res.status >= 300 && res.status < 400) throw new SourceError('Source redirected to another location; refusing to follow')
    if (!res.ok) throw new SourceError(`Source responded with HTTP ${res.status}`)
    const type = res.headers.get('content-type') ?? ''
    if (!/text\/html|application\/json|application\/rss\+xml|text\/xml|application\/xml/i.test(type)) {
      throw new SourceError(`Unsupported content type: ${type || 'unknown'}`)
    }
    const buffer = await res.arrayBuffer()
    if (buffer.byteLength > MAX_SOURCE_BYTES) throw new SourceError('Source response was too large')
    return new TextDecoder().decode(buffer).slice(0, MAX_SOURCE_BYTES)
  } catch (err) {
    if (err instanceof SourceError) throw err
    if (err instanceof Error && err.name === 'AbortError') throw new SourceError('Source request timed out')
    throw new SourceError(err instanceof Error ? err.message : 'Source fetch failed')
  } finally {
    clearTimeout(timer)
  }
}

export type RawCandidate = {
  title: string
  description: string
  merchantName: string | null
  bankName: string | null
  discountText: string | null
  expiresText: string | null
  sourceUrl: string | null
  rawText: string
  category?: string | null
}

export type SourceShape = {
  url: string
  source_type: string
  adapter_key?: string | null
}

/** Chooses the parser for a source. Real bank pages get a dedicated adapter, everything else falls back to generic HTML/JSON. */
export function parseSourceCandidates(source: SourceShape, content: string): RawCandidate[] {
  if (source.adapter_key === 'combank_rewards') return parseCombankRewards(content)
  if (source.source_type === 'json' || source.source_type === 'api') return parseJsonOffers(content)
  return parseHtmlOffers(content)
}

/**
 * Commercial Bank's Rewards & Promotions page renders one `a.reward` card per
 * campaign with a discount tag, category and validity line. The detail page
 * (href) is kept as the official source for each candidate.
 */
export function parseCombankRewards(html: string): RawCandidate[] {
  const $ = cheerio.load(html)
  const seen = new Set<string>()
  const candidates: RawCandidate[] = []

  $('a.reward').each((_, el) => {
    const node = $(el)
    const title = node.find('h3').first().text().replace(/\s+/g, ' ').trim()
    if (!title) return
    const href = node.attr('href') ?? ''
    const discountText = node.find('.offer-tag').text().replace(/\s+/g, ' ').trim() || null
    const validity = node.find('.valid-date').first().text().replace(/\s+/g, ' ').trim() || null
    const category = node.find('.category').first().text().replace(/\s+/g, ' ').trim() || null
    const key = `${title.toLowerCase()}|${validity ?? ''}`
    if (seen.has(key)) return
    seen.add(key)
    const sourceUrl = /^https:\/\//i.test(href) ? href.slice(0, 500) : null
    if (!sourceUrl) return
    candidates.push({
      title: title.slice(0, 200),
      description: [category, validity].filter(Boolean).join(' · ').slice(0, 800),
      merchantName: null,
      bankName: 'Commercial Bank of Ceylon',
      discountText: discountText ? discountText.slice(0, 120) : null,
      expiresText: validity ? validity.slice(0, 80) : null,
      sourceUrl,
      rawText: `${category ?? ''}. ${title}. ${discountText ?? ''}. ${validity ?? ''}`.slice(0, 600),
      category,
    })
  })

  return candidates.slice(0, 120)
}

/** Extracts offer-like blocks from a bank/merchant promotions HTML page. */
export function parseHtmlOffers(html: string): RawCandidate[] {
  const $ = cheerio.load(html)
  const candidates: RawCandidate[] = []
  const blocks = $('[data-offer], article.offer, .offer-card, .promotion').toArray()
  const fallback = blocks.length === 0 ? $('article').toArray() : blocks

  for (const el of fallback) {
    const node = $(el)
    const title = node.find('[data-offer-title], h2, h3').first().text().trim()
    if (!title) continue
    const description = node.find('[data-offer-description], p').first().text().trim()
    const merchantName = node.attr('data-merchant')?.trim() || node.find('[data-offer-merchant]').first().text().trim() || null
    const bankName = node.attr('data-bank')?.trim() || node.find('[data-offer-bank]').first().text().trim() || null
    const discountText = node.attr('data-discount')?.trim() || node.find('[data-offer-discount]').first().text().trim() || null
    const expiresText = node.attr('data-expires')?.trim() || node.find('[data-offer-expires], time').first().attr('datetime')?.trim() || null
    const href = node.find('a[href]').first().attr('href') ?? null
    candidates.push({
      title: title.slice(0, 200),
      description: description.slice(0, 800),
      merchantName: merchantName ? merchantName.slice(0, 120) : null,
      bankName: bankName ? bankName.slice(0, 120) : null,
      discountText: discountText ? discountText.slice(0, 120) : null,
      expiresText: expiresText ? expiresText.slice(0, 40) : null,
      sourceUrl: href ? safeHref(href) : null,
      rawText: node.text().replace(/\s+/g, ' ').trim().slice(0, 600),
    })
  }
  return candidates.slice(0, 30)
}

/** Parses a JSON feed shaped like { offers: [...] } or a bare array. */
export function parseJsonOffers(json: string): RawCandidate[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new SourceError('Source did not return valid JSON')
  }
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { offers?: unknown }).offers)
      ? (parsed as { offers: unknown[] }).offers
      : []
  const candidates: RawCandidate[] = []
  for (const item of list.slice(0, 30)) {
    if (!item || typeof item !== 'object') continue
    const o = item as Record<string, unknown>
    const str = (key: string, max = 200) => (typeof o[key] === 'string' ? (o[key] as string).trim().slice(0, max) : null)
    const title = str('title')
    if (!title) continue
    candidates.push({
      title,
      description: str('description', 800) ?? '',
      merchantName: str('merchant', 120) ?? str('merchant_name', 120),
      bankName: str('bank', 120) ?? str('bank_name', 120),
      discountText: str('discount', 120) ?? str('discount_text', 120),
      expiresText: str('expires', 40) ?? str('expiry', 40),
      sourceUrl: str('url', 500),
      rawText: JSON.stringify(item).slice(0, 600),
    })
  }
  return candidates
}

function safeHref(href: string): string | null {
  try {
    const url = new URL(href, 'https://fixtures.offerslanka.lk')
    return url.protocol === 'https:' ? url.toString() : null
  } catch {
    return null
  }
}
