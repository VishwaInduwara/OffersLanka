import { Sparkles } from 'lucide-react'
import { OfferCard } from '@/components/offer/offer-card'
import type { ScoredOffer } from '@/lib/recommendations'

export function RecommendedOffer({
  scored,
  saved,
  signedIn,
}: {
  scored: ScoredOffer
  saved: boolean
  signedIn: boolean
}) {
  return (
    <div className="flex flex-col gap-2">
      <OfferCard offer={scored.offer} saved={saved} signedIn={signedIn} />
      {scored.reasons.length > 0 && (
        <p className="flex items-start gap-1.5 px-1 text-xs leading-relaxed text-muted-foreground">
          <Sparkles className="mt-0.5 size-3.5 shrink-0 text-ai" aria-hidden="true" />
          <span>
            <span className="font-medium text-ai-foreground">Why this match:</span> {scored.reasons.join(' · ')}
          </span>
        </p>
      )}
    </div>
  )
}
