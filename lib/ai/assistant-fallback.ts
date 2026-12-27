import { searchOffers } from '@/lib/data/offers'
import { getReferenceData } from '@/lib/data/reference'
import { formatCurrency, formatDate } from '@/lib/format'
import { describeDiscount, offerTiming, timingLabel } from '@/lib/offers'
import type { OfferSearchParams } from '@/types'

const CATEGORY_KEYWORDS: Array<[RegExp, string]> = [
  [/grocer|supermarket|vegetable|fresh/i, 'groceries'],
  [/dining|restaurant|eat|food|lunch|dinner|dessert/i, 'restaurants'],
  [/delivery|takeaway/i, 'food-delivery'],
  [/hotel|stay|resort/i, 'hotels'],
  [/travel|flight|airfare|holiday|trip/i, 'travel'],
  [/fuel|petrol|diesel|car service|vehicle|servicing/i, 'fuel'],
  [/cinema|movie|entertainment/i, 'entertainment'],
  [/course|education|class|academy|tuition/i, 'education'],
  [/health|pharmacy|medicine|vitamin|wellness/i, 'healthcare'],
  [/phone|smartphone|mobile|tablet/i, 'mobile-phones'],
  [/laptop|tv|television|gadget|electronic/i, 'electronics'],
  [/fashion|cloth|shirt|dress|saree/i, 'fashion'],
  [/furniture|sofa|home decor/i, 'furniture'],
  [/appliance|washing machine|fridge/i, 'home-appliances'],
  [/beauty|salon|grooming|hair/i, 'beauty'],
  [/online shop|e-?commerce|marketplace/i, 'online-shopping'],
]

function extractUserText(messages: unknown[]): string {
  const last = messages[messages.length - 1] as { parts?: { type?: string; text?: string }[]; content?: unknown } | undefined
  if (last?.parts && Array.isArray(last.parts)) {
    return last.parts
      .filter((p) => p && p.type === 'text' && typeof p.text === 'string')
      .map((p) => p.text as string)
      .join(' ')
      .trim()
  }
  if (typeof last?.content === 'string') return last.content
  return ''
}

export function extractLastUserText(messages: unknown[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i] as { role?: string; parts?: { type?: string; text?: string }[]; content?: unknown }
    if (msg?.role && msg.role !== 'user') continue
    if (msg?.parts) {
      const text = msg.parts
        .filter((p) => p && p.type === 'text' && typeof p.text === 'string')
        .map((p) => p.text as string)
        .join(' ')
        .trim()
      if (text) return text
    }
    if (typeof msg?.content === 'string' && msg.content.trim()) return msg.content.trim()
  }
  return extractUserText(messages)
}

/**
 * Deterministic answer used when the AI Gateway is unavailable: interprets the
 * question with keyword matching and answers from the same live search the
 * Explore page uses. Never invented — every line links to a real offer.
 */
export async function buildHeuristicAnswer(messages: unknown[]): Promise<string> {
  const question = extractLastUserText(messages)
  const ref = await getReferenceData()
  const params: OfferSearchParams = { verified: true, perPage: 4, sort: 'recommended' }
  const notes: string[] = []

  if (!question) {
    return 'The AI model is not available right now. Ask about a bank, category or amount — for example "grocery offers this weekend" — or browse the Explore page.'
  }

  const lower = question.toLowerCase()

  const bank = ref.banks.find((b) => lower.includes(b.name.toLowerCase()) || lower.includes(b.short_name.toLowerCase()) || new RegExp(`\\b${b.slug.replace(/-/g, '[ -]?')}\\b`, 'i').test(lower))
  if (bank) {
    params.bank = bank.slug
    notes.push(`bank: ${bank.name}`)
  }

  for (const [pattern, slug] of CATEGORY_KEYWORDS) {
    if (pattern.test(question) && ref.categories.some((c) => c.slug === slug)) {
      params.category = slug
      notes.push(`category: ${ref.categories.find((c) => c.slug === slug)?.name ?? slug}`)
      break
    }
  }

  const city = ref.cities.find((c) => new RegExp(`\\b${c.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(question))
  if (city) {
    params.city = city.slug
    notes.push(`city: ${city.name}`)
  }

  if (/weekend|saturday|sunday/i.test(question)) {
    params.weekend = true
    notes.push('weekends only')
  }
  if (/install?ment|emi|0\s?%/i.test(question)) {
    params.installments = true
    notes.push('installment offers')
  }
  if (/cashback|money back/i.test(question)) {
    params.cashback = true
    notes.push('cashback')
  }
  if (/online|app|website/i.test(question)) {
    params.onlineOnly = true
    notes.push('online only')
  }
  if (/\bcredit card/i.test(question)) {
    params.cardKind = 'credit'
    notes.push('credit cards')
  } else if (/\bdebit card/i.test(question)) {
    params.cardKind = 'debit'
    notes.push('debit cards')
  }

  const amountMatch = question.match(/(?:rs\.?|lkr)\s*([\d,]{3,})/i) ?? question.match(/\b(\d{4,7})\b/)
  if (amountMatch) {
    const amount = Number(amountMatch[1].replace(/,/g, ''))
    if (Number.isFinite(amount) && amount >= 1000) {
      params.maxMinPurchase = amount
      notes.push(`min. spend up to ${formatCurrency(amount, { decimals: false })}`)
    }
  }

  let result = await searchOffers(params)
  if (result.items.length === 0 && params.verified) {
    result = await searchOffers({ ...params, verified: false })
  }

  const header = [
    'The AI model is not available in this workspace right now (AI Gateway credit has not been enabled), so I answered using the same live search as the Explore page.',
    notes.length > 0 ? `I filtered by: ${notes.join(', ')}.` : 'No filters were clear from your question, so these are the top live offers.',
  ].join(' ')

  if (result.items.length === 0) {
    return `${header}\n\nNo live offers matched. Try removing a filter, or open /explore to browse everything.`
  }

  const lines = result.items.map((o, i) => {
    const timing = offerTiming(o.start_date, o.end_date)
    const demo = o.is_demo ? ' (demo data)' : ''
    return `${i + 1}. [${o.title}](/offers/${o.slug}) — ${o.merchant_name}${o.bank_name ? `, ${o.bank_name}` : ''}${demo}. ${describeDiscount(o)}. ${timingLabel(timing)} (${formatDate(o.end_date)}).`
  })

  return `${header}\n\n${lines.join('\n')}\n\nShowing ${result.items.length} of ${result.total} matching offers. Always confirm terms with the bank or merchant before you pay.`
}
