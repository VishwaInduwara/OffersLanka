import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  type UIMessage,
} from 'ai'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { calculateDiscount, calculateInstallment } from '@/lib/calculations'
import { getActiveOfferCounts, getOfferDetail, searchOffers } from '@/lib/data/offers'
import { getReferenceData } from '@/lib/data/reference'
import { formatDate } from '@/lib/format'
import { describeDiscount, locationSummary, offerTiming, timingLabel } from '@/lib/offers'
import { AI_MODEL, isGatewayAvailable } from '@/lib/ai/gateway'
import { buildHeuristicAnswer } from '@/lib/ai/assistant-fallback'

export const maxDuration = 30

const MODEL = AI_MODEL
const MAX_MESSAGES = 12

// Naive in-memory rate limit: protects the model budget for a single instance.
const hits = new Map<string, number[]>()
function allowRequest(key: string): boolean {
  const now = Date.now()
  const windowMs = 60_000
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (recent.length >= 15) {
    hits.set(key, recent)
    return false
  }
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 500) {
    for (const [k, v] of hits) if (v.every((t) => now - t > windowMs)) hits.delete(k)
  }
  return true
}

function fallbackStream(message: string): Response {
  return createUIMessageStreamResponse({
    stream: createUIMessageStream({
      execute: ({ writer }) => {
        const id = `fallback-${Date.now()}`
        writer.write({ type: 'text-start', id })
        writer.write({ type: 'text-delta', id, delta: message })
        writer.write({ type: 'text-end', id })
      },
    }),
  })
}

const SYSTEM_PROMPT = `You are the OffersLanka assistant, helping people in Sri Lanka find credit and debit card offers.

Rules:
- ALWAYS use the provided tools to look up offers, offer details, installment plans, the signed-in user's cards and calculations. Never invent offers, banks, discounts, dates or terms.
- When you mention an offer, include a markdown link to it, e.g. [25% off fashion at Ceylon Threads](/offers/ceylon-threads-visa-weekend-25).
- Say when an offer is marked as demo data (fictional sample) or not yet verified.
- Use "Rs." for Sri Lankan rupees (e.g. Rs. 5,000). Dates are in Asia/Colombo time.
- You are not a financial adviser. Do not give investment advice; for eligibility or terms tell the user to confirm with the bank or merchant.
- Be concise: short paragraphs or bullet points, at most ~150 words unless the user asks for detail.
- If no tool results match, say so honestly and suggest broader filters or the Explore page.
- Reply in the user's language (English, Sinhala or Tamil) when it is clear from their message.`

const tools = {
  search_offers: {
    description:
      'Search live published card offers. Filters are optional; omit them to get top recommendations. Bank/category/city values are slugs (use list_reference_data to check valid slugs).',
    inputSchema: z.object({
      query: z.string().optional().describe('free-text keywords such as a merchant or product'),
      bank: z.string().optional().describe('bank slug, e.g. "sampath"'),
      category: z.string().optional().describe('category slug, e.g. "groceries"'),
      city: z.string().optional().describe('city slug, e.g. "colombo"'),
      card_kind: z.enum(['credit', 'debit', 'prepaid']).optional(),
      online_only: z.boolean().optional(),
      weekend: z.boolean().optional().describe('true to find offers valid on weekends'),
      min_discount: z.number().min(0).max(100).optional(),
      installments: z.boolean().optional(),
      cashback: z.boolean().optional(),
      max_min_spend: z.number().min(0).optional().describe('only offers whose minimum spend is at or below this amount in LKR'),
    }),
    execute: async (args: {
      query?: string
      bank?: string
      category?: string
      city?: string
      card_kind?: 'credit' | 'debit' | 'prepaid'
      online_only?: boolean
      weekend?: boolean
      min_discount?: number
      installments?: boolean
      cashback?: boolean
      max_min_spend?: number
    }) => {
      const result = await searchOffers({
        q: args.query,
        bank: args.bank,
        category: args.category,
        city: args.city,
        cardKind: args.card_kind,
        onlineOnly: args.online_only,
        weekend: args.weekend,
        minDiscount: args.min_discount,
        installments: args.installments,
        cashback: args.cashback,
        maxMinPurchase: args.max_min_spend,
        verified: true,
        perPage: 6,
      })
      return {
        total: result.total,
        offers: result.items.map((o) => ({
          slug: o.slug,
          title: o.title,
          merchant: o.merchant_name,
          bank: o.bank_name,
          deal: describeDiscount(o),
          min_spend_lkr: o.min_purchase,
          ends: o.end_date,
          timing: timingLabel(offerTiming(o.start_date, o.end_date)),
          verified: o.verification_status === 'verified',
          demo: o.is_demo,
          url: `/offers/${o.slug}`,
        })),
        note: 'verified=true filters to verified offers. demo=true means fictional sample data.',
      }
    },
  },
  get_offer_details: {
    description: 'Fetch full details for one offer by its slug: terms, eligible cards, locations, installment plans, validity and verification.',
    inputSchema: z.object({ slug: z.string().describe('offer slug, e.g. "ceylon-threads-visa-weekend-25"') }),
    execute: async ({ slug }: { slug: string }) => {
      const offer = await getOfferDetail(slug)
      if (!offer) return { found: false, message: 'No published offer with that slug.' }
      return {
        found: true,
        title: offer.title,
        merchant: offer.merchant.name,
        bank: offer.bank?.name ?? null,
        deal: describeDiscount(offer),
        description: offer.description,
        min_spend_lkr: offer.min_purchase,
        max_discount_lkr: offer.max_discount,
        valid_from: offer.start_date,
        valid_until: offer.end_date,
        days_valid: offer.valid_weekdays,
        online_only: offer.online_only,
        promo_code: offer.promo_code,
        terms: offer.terms,
        eligible_cards: offer.eligible_cards.map((c) => `${c.kind} ${c.network}${c.tier ? ` (${c.tier})` : ''}`),
        locations: locationSummary(offer),
        installment_plans: offer.installment_plans.map((p) => ({
          title: p.title,
          bank: p.bank?.name ?? null,
          months: p.months,
          method: p.interest_method,
          annual_rate: p.annual_rate,
          processing_fee_lkr: p.processing_fee,
          min_amount_lkr: p.min_amount,
          interest_on: p.amount_basis,
          terms: p.terms,
        })),
        verified: offer.verification_status === 'verified',
        last_checked: offer.last_checked_at ? formatDate(offer.last_checked_at) : null,
        demo: offer.is_demo,
        source_url: offer.source_url,
        url: `/offers/${offer.slug}`,
      }
    },
  },
  list_reference_data: {
    description: 'List valid bank, category and city slugs, plus how many live offers exist.',
    inputSchema: z.object({}),
    execute: async () => {
      const [ref, counts] = await Promise.all([getReferenceData(), getActiveOfferCounts()])
      return {
        live_offer_count: counts.total,
        banks: ref.banks.map((b) => ({ slug: b.slug, name: b.name, live_offers: counts.byBank[b.id] ?? 0 })),
        categories: ref.categories.map((c) => ({ slug: c.slug, name: c.name, live_offers: counts.byCategory[c.id] ?? 0 })),
        cities: ref.cities.slice(0, 40).map((c) => ({ slug: c.slug, name: c.name })),
      }
    },
  },
  get_my_cards: {
    description: "List the signed-in user's saved card products (for eligibility checks). Returns signedIn=false for guests.",
    inputSchema: z.object({}),
    execute: async () => {
      const supabase = await createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return { signedIn: false, cards: [], message: 'Ask the user to sign in and add cards in My cards to check eligibility.' }
      const { data } = await supabase
        .from('user_cards')
        .select('card_product:card_products(name, kind, network, bank:banks(name, slug))')
        .eq('user_id', user.id)
      const cards = ((data ?? []) as unknown as { card_product: { name: string; kind: string; network: string; bank: { name: string; slug: string } | null } | null }[])
        .map((r) => r.card_product)
        .filter(Boolean)
        .map((c) => ({ card: c!.name, bank: c!.bank?.name ?? null, bank_slug: c!.bank?.slug ?? null, kind: c!.kind, network: c!.network }))
      return { signedIn: true, cards }
    },
  },
  compare_offers: {
    description: 'Compare 2-4 offers by slug for a given purchase amount in LKR; returns estimated savings and effective rate for each.',
    inputSchema: z.object({
      slugs: z.array(z.string()).min(2).max(4),
      amount_lkr: z.number().min(0).max(100_000_000),
    }),
    execute: async ({ slugs, amount_lkr }: { slugs: string[]; amount_lkr: number }) => {
      const details = await Promise.all(slugs.map((s) => getOfferDetail(s)))
      const rows = details
        .filter((d): d is NonNullable<typeof d> => Boolean(d))
        .map((o) => {
          const result = calculateDiscount(
            {
              discountType: o.discount_type,
              discountPercent: o.discount_percent,
              fixedAmount: o.fixed_amount,
              cashbackAmount: o.cashback_amount,
              maxDiscount: o.max_discount,
              minPurchase: o.min_purchase,
            },
            amount_lkr,
          )
          return {
            slug: o.slug,
            title: o.title,
            merchant: o.merchant.name,
            bank: o.bank?.name ?? null,
            eligible: result.eligible,
            savings_lkr: result.savings,
            pay_at_counter_lkr: result.payAtCounter,
            effective_rate_percent: result.effectiveRate,
            explanation: result.explanation,
            ends: o.end_date,
            url: `/offers/${o.slug}`,
          }
        })
      const best = rows.filter((r) => r.eligible).sort((a, b) => b.savings_lkr - a.savings_lkr)[0] ?? null
      return { amount_lkr, compared: rows.length, best_savings_slug: best?.slug ?? null, rows, note: 'Estimated at the given amount; bank statements are final.' }
    },
  },
  estimate_installment: {
    description: 'Estimate monthly payment, total interest and total payable for an installment plan.',
    inputSchema: z.object({
      amount_lkr: z.number().min(0).max(100_000_000),
      months: z.number().int().min(1).max(60),
      method: z.enum(['zero', 'flat', 'reducing']),
      annual_rate_percent: z.number().min(0).max(100),
      processing_fee_lkr: z.number().min(0).max(1_000_000).optional(),
    }),
    execute: async (args: { amount_lkr: number; months: number; method: 'zero' | 'flat' | 'reducing'; annual_rate_percent: number; processing_fee_lkr?: number }) => {
      const r = calculateInstallment({
        amount: args.amount_lkr,
        months: args.months,
        method: args.method,
        annualRate: args.annual_rate_percent,
        processingFee: args.processing_fee_lkr ?? 0,
      })
      return {
        monthly_lkr: r.monthly,
        total_interest_lkr: r.totalInterest,
        processing_fee_lkr: r.processingFee,
        total_payable_lkr: r.totalPayable,
        extra_cost_percent: r.extraCostRate,
        formula: r.formula,
      }
    },
  },
  find_installment_plans: {
    description: 'Find active installment plans whose minimum transaction is at or below an amount in LKR.',
    inputSchema: z.object({
      amount_lkr: z.number().min(0).max(100_000_000),
      months: z.number().int().min(1).max(60).optional(),
    }),
    execute: async ({ amount_lkr, months }: { amount_lkr: number; months?: number }) => {
      const supabase = await createClient()
      const { data } = await supabase
        .from('installment_plans')
        .select('title, min_amount, interest_method, annual_rate, months, processing_fee, amount_basis, terms, bank:banks(name, slug), merchant:merchants(name, slug), offer:offers(slug, title, status, end_date)')
        .eq('is_active', true)
        .lte('min_amount', amount_lkr)
        .order('min_amount', { ascending: true })
        .limit(12)
      type Row = {
        title: string
        min_amount: number
        interest_method: string
        annual_rate: number
        months: number[]
        processing_fee: number | null
        amount_basis: string
        terms: string | null
        bank: { name: string; slug: string } | null
        merchant: { name: string; slug: string } | null
        offer: { slug: string; title: string; status: string; end_date: string } | null
      }
      const rows = ((data ?? []) as unknown as Row[])
        .filter((r) => !months || r.months.includes(months))
        .filter((r) => !r.offer || r.offer.status === 'published')
        .slice(0, 6)
        .map((r) => ({
          bank: r.bank?.name ?? null,
          merchant: r.merchant?.name ?? null,
          title: r.title,
          min_transaction_lkr: r.min_amount,
          months: r.months,
          method: r.interest_method,
          annual_rate_percent: r.annual_rate,
          processing_fee_lkr: r.processing_fee,
          interest_on: r.amount_basis,
          terms: r.terms,
          offer_url: r.offer && r.offer.status === 'published' ? `/offers/${r.offer.slug}` : null,
        }))
      return { count: rows.length, plans: rows }
    },
  },
}

export async function POST(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0]?.trim() || 'local'
  if (!allowRequest(ip)) {
    return Response.json({ error: 'rate_limited' }, { status: 429 })
  }

  let payload: { messages?: unknown }
  try {
    payload = (await req.json()) as { messages?: unknown }
  } catch {
    return Response.json({ error: 'invalid_json' }, { status: 400 })
  }

  if (!Array.isArray(payload.messages) || payload.messages.length === 0) {
    return Response.json({ error: 'messages_required' }, { status: 400 })
  }

  const incoming = (payload.messages as UIMessage[]).slice(-MAX_MESSAGES)

  // If the AI Gateway is unavailable (e.g. no gateway credit), answer from live
  // search with a deterministic fallback instead of surfacing an error.
  if (!(await isGatewayAvailable())) {
    const answer = await buildHeuristicAnswer(payload.messages as unknown[])
    return fallbackStream(answer)
  }

  try {
    const result = streamText({
      model: MODEL,
      system: SYSTEM_PROMPT,
      messages: await convertToModelMessages(incoming),
      tools,
      stopWhen: stepCountIs(6),
    })

    return result.toUIMessageStreamResponse({
      onError: (error) => {
        console.error('[v0] assistant stream error:', error instanceof Error ? error.message : String(error))
        return 'The assistant could not finish that answer. Please try again, or use Explore search and the calculators.'
      },
    })
  } catch (error) {
    console.error('[v0] assistant failed to start:', error instanceof Error ? error.message : String(error))
    return fallbackStream(
      'The AI assistant is temporarily unavailable. You can still search offers on the Explore page, compare them side by side, or use the calculators — all with live data.',
    )
  }
}
