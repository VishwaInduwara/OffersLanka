import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { OfferForm, type OfferFormValues } from '@/components/admin/offer-form'
import { requireStaff } from '@/lib/auth'
import { getReferenceData } from '@/lib/data/reference'
import { todayInColombo } from '@/lib/format'

export default async function AdminNewOfferPage() {
  await requireStaff()
  const ref = await getReferenceData()
  const today = todayInColombo()
  const end = new Date(`${today}T00:00:00Z`)
  end.setUTCDate(end.getUTCDate() + 30)

  const initial: OfferFormValues = {
    title: '',
    slug: '',
    description: '',
    merchant_id: '',
    bank_id: '',
    discount_type: 'percentage',
    discount_percent: '10',
    fixed_amount: '',
    cashback_amount: '',
    max_discount: '',
    min_purchase: '0',
    start_date: today,
    end_date: end.toISOString().slice(0, 10),
    valid_weekdays: [0, 1, 2, 3, 4, 5, 6],
    online_only: false,
    promo_code: '',
    terms: '',
    redemption_instructions: '',
    source_url: '',
    status: 'pending_review',
    verification_status: 'unverified',
    is_featured: false,
    category_ids: [],
    card_kinds: [],
  }

  return (
    <div>
      <Link href="/admin/offers" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to offers
      </Link>
      <h2 className="mt-3 font-display text-xl font-bold">New offer</h2>
      <p className="mt-1 text-sm text-muted-foreground">Offers start as pending review and are attached to the selected bank&apos;s cards.</p>
      <div className="mt-5">
        <OfferForm initial={initial} merchants={ref.merchants} banks={ref.banks} categories={ref.categories} />
      </div>
    </div>
  )
}
