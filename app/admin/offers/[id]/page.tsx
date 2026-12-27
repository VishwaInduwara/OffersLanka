import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { OfferForm, type OfferFormValues } from '@/components/admin/offer-form'
import { requireStaff } from '@/lib/auth'
import { getAdminOffer } from '@/lib/data/admin'
import { getReferenceData } from '@/lib/data/reference'
import { createClient } from '@/lib/supabase/server'
import { formatDate, relativeTime } from '@/lib/format'

type Row = {
  id: string
  slug: string
  title: string
  description: string | null
  merchant_id: string
  bank_id: string | null
  discount_type: OfferFormValues['discount_type']
  discount_percent: number | null
  fixed_amount: number | null
  cashback_amount: number | null
  max_discount: number | null
  min_purchase: number | null
  start_date: string
  end_date: string
  valid_weekdays: number[]
  online_only: boolean
  promo_code: string | null
  terms: string | null
  redemption_instructions: string | null
  source_url: string | null
  status: OfferFormValues['status']
  verification_status: OfferFormValues['verification_status']
  is_featured: boolean
  offer_categories?: { category_id: string }[]
  offer_cards?: { card_product_id: string; card_products?: { kind: string } | { kind: string }[] | null }[]
}

export default async function AdminEditOfferPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff()
  const { id } = await params
  const raw = await getAdminOffer(id)
  if (!raw) notFound()
  const offer = raw as unknown as Row
  const ref = await getReferenceData()

  const supabase = await createClient()
  const [{ data: versions }, { data: logs }] = await Promise.all([
    supabase.from('offer_versions').select('id, change_type, created_at').eq('offer_id', id).order('created_at', { ascending: false }).limit(5),
    supabase.from('audit_logs').select('id, action, created_at').eq('entity_id', id).order('created_at', { ascending: false }).limit(5),
  ])

  const initial: OfferFormValues = {
    id: offer.id,
    title: offer.title,
    slug: offer.slug,
    description: offer.description ?? '',
    merchant_id: offer.merchant_id,
    bank_id: offer.bank_id ?? '',
    discount_type: offer.discount_type,
    discount_percent: offer.discount_percent?.toString() ?? '',
    fixed_amount: offer.fixed_amount?.toString() ?? '',
    cashback_amount: offer.cashback_amount?.toString() ?? '',
    max_discount: offer.max_discount?.toString() ?? '',
    min_purchase: offer.min_purchase?.toString() ?? '0',
    start_date: offer.start_date,
    end_date: offer.end_date,
    valid_weekdays: offer.valid_weekdays ?? [0, 1, 2, 3, 4, 5, 6],
    online_only: offer.online_only,
    promo_code: offer.promo_code ?? '',
    terms: offer.terms ?? '',
    redemption_instructions: offer.redemption_instructions ?? '',
    source_url: offer.source_url ?? '',
    status: offer.status,
    verification_status: offer.verification_status,
    is_featured: offer.is_featured,
    category_ids: (offer.offer_categories ?? []).map((c) => c.category_id),
    card_kinds: [
      ...new Set(
        (offer.offer_cards ?? [])
          .map((oc) => {
            const cp = oc.card_products
            return Array.isArray(cp) ? cp[0]?.kind : cp?.kind
          })
          .filter((kind): kind is string => Boolean(kind)),
      ),
    ],
  }

  return (
    <div>
      <Link href="/admin/offers" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to offers
      </Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Edit offer</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {offer.status === 'published' ? (
              <Link href={`/offers/${offer.slug}`} className="font-medium text-primary hover:underline">
                View public page
              </Link>
            ) : (
              'Not visible publicly until published.'
            )}
          </p>
        </div>
        <div className="text-xs text-muted-foreground">
          {versions && versions.length > 0 && (
            <p>
              {versions.length} version{versions.length === 1 ? '' : 's'} recorded · last change {relativeTime(versions[0].created_at as string)} (
              {(versions[0].change_type as string).replace('_', ' ')})
            </p>
          )}
          {logs && logs.length > 0 && <p>Last audit: {(logs[0].action as string)} · {formatDate(logs[0].created_at as string)}</p>}
        </div>
      </div>

      <div className="mt-5">
        <OfferForm initial={initial} merchants={ref.merchants} banks={ref.banks} categories={ref.categories} />
      </div>
    </div>
  )
}
