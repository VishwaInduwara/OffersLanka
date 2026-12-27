import { generateText, Output } from 'ai'
import { z } from 'zod'
import { EXTRACTION_MODEL, isGatewayAvailable } from '@/lib/ai/gateway'
import type { RawCandidate } from './adapters'

export const extractedOfferSchema = z.object({
  title: z.string().min(4).max(200),
  description: z.string().max(800),
  merchant_name: z.string().max(120),
  bank_name: z.string().max(120).nullable(),
  discount_type: z.enum(['percentage', 'fixed', 'cashback', 'installment']),
  discount_percent: z.number().min(0).max(100).nullable(),
  fixed_amount: z.number().min(0).max(10_000_000).nullable(),
  cashback_amount: z.number().min(0).max(10_000_000).nullable(),
  max_discount: z.number().min(0).max(10_000_000).nullable(),
  min_purchase: z.number().min(0).max(10_000_000),
  end_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
    .nullable(),
  promo_code: z.string().max(40).nullable(),
  terms: z.string().max(1000).nullable(),
})

export type ExtractedOffer = z.infer<typeof extractedOfferSchema> & { confidence: number; method: 'ai' | 'heuristic' }

const aiResponseSchema = z.object({ offers: z.array(extractedOfferSchema).max(10) })

const SYSTEM = `You extract credit/debit card promotions from raw source text for OffersLanka (Sri Lanka).
Rules:
- Only use facts present in the provided text. Never invent amounts, dates, merchants or banks.
- Dates must be ISO YYYY-MM-DD; if the text gives "valid until 28 February 2027", use 2027-02-28. If no end date is stated, use null.
- discount_type: "percentage" for % off, "fixed" for flat Rs. amount off, "cashback" for cashback, "installment" for installment plans even when they also give a discount.
- Put the percentage in discount_percent (without the % sign); flat amounts in fixed_amount; cashback amounts in cashback_amount; caps in max_discount; minimum spend in min_purchase (0 when none is stated).
- Use the exact merchant and bank names as written. If no bank is named, bank_name must be null.
- promo_code only when an explicit code is shown.
- Keep terms to the key conditions (caps, minimum spend, excluded days/outlets).`

const MONTHS: Record<string, number> = {
  january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4, may: 5, june: 6, jun: 6,
  july: 7, jul: 7, august: 8, aug: 8, september: 9, sep: 9, sept: 9, october: 10, oct: 10, november: 11, nov: 11,
  december: 12, dec: 12,
}

const isoDay = (year: string, month: number, day: string) =>
  `${year}-${String(month).padStart(2, '0')}-${day.padStart(2, '0')}`

/** Reads the end date from phrasing like "Offer valid till 31st December 2026", "31 Dec 2026" or "2026-12-31". */
export function parseOfferEndDate(text: string | null | undefined): string | null {
  if (!text) return null
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/)
  if (iso) return iso[0]
  const dayFirst = text.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+),?\s+(\d{4})\b/)
  if (dayFirst) {
    const month = MONTHS[dayFirst[2].toLowerCase()]
    if (month) return isoDay(dayFirst[3], month, dayFirst[1])
  }
  const monthFirst = text.match(/\b([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/)
  if (monthFirst) {
    const month = MONTHS[monthFirst[1].toLowerCase()]
    if (month) return isoDay(monthFirst[3], month, monthFirst[2])
  }
  const numeric = text.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/)
  if (numeric) return isoDay(numeric[3], Number(numeric[2]), numeric[1])
  return null
}

const BANK_NAME = /^(commercial bank|combank|hnb|hatton national|sampath|ndb|seylan|boc|bank of ceylon|peoples|people's|pan asia|dfcc|amana|ntb|nations trust|lolc|visa|mastercard?|amex)\b/i

function extractMerchantName(candidate: RawCandidate): string | null {
  if (candidate.merchantName) return candidate.merchantName
  const title = candidate.title
  const patterns = [
    /\bat\s+([A-Z][\w'&.-]*(?:\s+[A-Z0-9][\w'&.-]*){0,4})/,
    /\bwith\s+([A-Z][\w'&.-]*(?:\s+[A-Z0-9][\w'&.-]*){0,3})\s+(?:using|when|for|credit|debit|cards?)\b/,
    /\b(?:using|via)\s+(?:the\s+)?([A-Z][\w'&.-]*(?:\s+[A-Z][\w'&.-]*){0,3})/,
  ]
  for (const pattern of patterns) {
    const match = title.match(pattern)
    const name = match?.[1]?.trim()
    if (name && !BANK_NAME.test(name) && name.length >= 2) return name.replace(/\s+(?:using|with|when)$/i, '')
  }
  return null
}

/** Keyword + regex extraction used when the AI model is unavailable. */
export function heuristicExtract(candidate: RawCandidate): ExtractedOffer | null {
  const text = `${candidate.title}. ${candidate.description}. ${candidate.rawText}`
  const discountSource = candidate.discountText ? `${candidate.discountText}. ${text}` : text
  const pct = discountSource.match(/(\d+(?:\.\d+)?)\s*%/)
  const rsAmounts = [...discountSource.matchAll(/Rs\.?\s*([\d,]+)/gi)].map((m) => Number(m[1].replace(/,/g, ''))).filter(Number.isFinite)
  const lower = text.toLowerCase()
  const isCashback = /cashback/.test(lower)
  const isInstallment = /install?ment|emi\b|easy payment|0\s*% interest/.test(lower)

  let discountType: ExtractedOffer['discount_type'] = 'percentage'
  if (isInstallment) discountType = 'installment'
  else if (isCashback) discountType = 'cashback'
  else if (!pct && rsAmounts.length > 0) discountType = 'fixed'

  const percent = pct ? Number(pct[1]) : null
  const capMatch = text.match(/(?:up to|maximum(?: discount| cashback)?(?: of)?|max\.?)\s*Rs\.?\s*([\d,]+)/i)
  const minMatch = text.match(/(?:minimum (?:spend|transaction|order)|min\.? (?:spend|transaction)|spends? over|orders? over|on spends over)\s*(?:of\s*)?Rs\.?\s*([\d,]+)/i)
  const codeMatch = text.match(/promo code\s+([A-Z0-9]{4,20})/i)

  const merchantName = extractMerchantName(candidate) ?? 'Unknown merchant'
  let bankName = candidate.bankName
  if (!bankName) {
    const bank = candidate.title.match(/with\s+([A-Z][\w'&.-]*(?:\s+[A-Z][\w'&.-]*){0,4})\s+(?:credit|debit|cards?)/)
    bankName = bank && BANK_NAME.test(bank[1]) ? bank[1] : null
  }

  const endDate = parseOfferEndDate(candidate.expiresText)
  const discountValue = rsAmounts[0] ?? null
  const fixedAmount = discountType === 'fixed' ? (discountValue ?? 0) : null
  const cashbackAmount = discountType === 'cashback' && !percent ? (discountValue ?? 0) : null

  if (discountType === 'percentage' && !percent) return null
  if (discountType === 'fixed' && !fixedAmount) return null
  if (discountType === 'cashback' && !percent && !cashbackAmount) return null
  if (discountType === 'installment' && !percent && !fixedAmount) return null

  return {
    title: candidate.title.slice(0, 200),
    description: (candidate.description || candidate.rawText).slice(0, 800),
    merchant_name: merchantName.slice(0, 120),
    bank_name: bankName ? bankName.slice(0, 120) : null,
    discount_type: discountType,
    discount_percent: discountType === 'percentage' || discountType === 'cashback' ? percent : discountType === 'installment' ? (percent && percent < 100 && !/0\s*%/.test(text) ? percent : null) : null,
    fixed_amount: fixedAmount,
    cashback_amount: cashbackAmount,
    max_discount: capMatch ? Number(capMatch[1].replace(/,/g, '')) : null,
    min_purchase: minMatch ? Number(minMatch[1].replace(/,/g, '')) : 0,
    end_date: endDate,
    promo_code: codeMatch ? codeMatch[1].toUpperCase() : null,
    terms: null,
    confidence: 0.45,
    method: 'heuristic',
  }
}

const normalizeTitle = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/**
 * Uses the AI SDK + Gateway to structure candidates that heuristics could not
 * read confidently; falls back to heuristics for everything else.
 */
export async function extractOffers(
  candidates: RawCandidate[],
  options: { maxAiCandidates?: number } = {},
): Promise<{ offers: ExtractedOffer[]; usedAi: boolean }> {
  if (candidates.length === 0) return { offers: [], usedAi: false }

  const heuristic = candidates.map(heuristicExtract).filter((o): o is ExtractedOffer => Boolean(o))

  if (await isGatewayAvailable()) {
    const weak = candidates
      .filter((c) => {
        const h = heuristicExtract(c)
        return !h || h.merchant_name === 'Unknown merchant'
      })
      .slice(0, options.maxAiCandidates ?? 16)
    const batches: RawCandidate[][] = []
    for (let i = 0; i < weak.length; i += 8) batches.push(weak.slice(i, i + 8))

    try {
      const aiOffers: ExtractedOffer[] = []
      for (const batch of batches) {
        const { output } = await generateText({
          model: EXTRACTION_MODEL,
          system: SYSTEM,
          output: Output.object({ schema: aiResponseSchema }),
          prompt: `Extract the card promotions from these source items (JSON):\n${JSON.stringify(batch, null, 1)}`,
        })
        if (output?.offers?.length) {
          aiOffers.push(...output.offers.map((o) => ({ ...o, confidence: 0.82, method: 'ai' as const })))
        }
      }
      if (aiOffers.length > 0) {
        const aiTitles = new Set(aiOffers.map((o) => normalizeTitle(o.title)))
        return {
          usedAi: true,
          offers: [...aiOffers, ...heuristic.filter((h) => !aiTitles.has(normalizeTitle(h.title)))],
        }
      }
    } catch (error) {
      console.error('[v0] AI extraction failed, using heuristic:', error instanceof Error ? error.message : String(error))
    }
  }

  return { offers: heuristic, usedAi: false }
}
