import { OfferGrid } from '@/components/offer/offer-grid'
import { SectionHeading } from '@/components/ui/section-heading'
import type { OfferListItem } from '@/types'

export function OfferSection({
  title,
  eyebrow,
  description,
  href,
  offers,
  savedIds,
  signedIn,
  linkLabel,
}: {
  title: string
  eyebrow?: string
  description?: string
  href?: string
  offers: OfferListItem[]
  savedIds?: Set<string>
  signedIn?: boolean
  linkLabel?: string
}) {
  if (offers.length === 0) return null
  return (
    <section className="page-container mt-14">
      <SectionHeading title={title} eyebrow={eyebrow} description={description} href={href} linkLabel={linkLabel} />
      <OfferGrid offers={offers} savedIds={savedIds} signedIn={signedIn} className="mt-5" />
    </section>
  )
}
