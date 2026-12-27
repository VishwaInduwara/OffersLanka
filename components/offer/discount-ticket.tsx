import { discountHeadline, type DiscountShape } from '@/lib/offers'
import { cn } from '@/lib/utils'

/** Voucher-style stub showing the headline discount value. */
export function DiscountTicket({
  offer,
  className,
  size = 'md',
}: {
  offer: DiscountShape
  className?: string
  size?: 'sm' | 'md'
}) {
  const headline = discountHeadline(offer)
  const valueLength = headline.value.length
  const valueSize =
    size === 'sm'
      ? valueLength > 9
        ? 'text-xs'
        : valueLength > 5
          ? 'text-sm'
          : 'text-lg'
      : valueLength > 9
        ? 'text-base'
        : valueLength > 6
          ? 'text-xl'
          : 'text-2xl'

  return (
    <div
      className={cn(
        'ticket-stub flex flex-col items-center justify-center gap-0.5 px-2.5 text-center',
        headline.tone === 'savings' ? 'tone-savings' : 'tone-primary',
        size === 'sm' ? 'py-2.5' : 'py-4',
        className,
      )}
    >
      <span className={cn('font-display leading-none font-extrabold tracking-tight whitespace-nowrap tabular-nums', valueSize)}>
        {headline.value}
      </span>
      <span className="text-[10px] font-bold tracking-[0.14em] uppercase opacity-90">{headline.label}</span>
    </div>
  )
}
