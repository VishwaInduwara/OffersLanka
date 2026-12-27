import Link from 'next/link'
import { cn } from '@/lib/utils'

/**
 * OffersLanka mark: a price tag bearing a "percent" cut with a tea-leaf accent,
 * the leaf nodding to Sri Lanka's highland tea country.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" role="img" aria-label="OffersLanka" className={cn('size-9', className)}>
      <defs>
        <linearGradient id="ol-mark-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--brand-royal)" />
          <stop offset="100%" stopColor="var(--primary)" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="40" height="40" rx="11" fill="url(#ol-mark-bg)" />
      <g transform="rotate(-28 19 20)">
        <rect x="10.5" y="9" width="17" height="22" rx="3.6" fill="var(--primary-foreground)" opacity="0.96" />
        <circle cx="19" cy="14.4" r="1.7" fill="var(--brand-royal)" />
        <circle cx="16.2" cy="21.4" r="1.9" fill="none" stroke="var(--brand-royal)" strokeWidth="1.5" />
        <circle cx="21.8" cy="26" r="1.9" fill="none" stroke="var(--brand-royal)" strokeWidth="1.5" />
        <path d="M22.6 20.2 L15.4 27.2" stroke="var(--brand-royal)" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      <path
        d="M23.2 32.4c4.7-.5 8-2.9 9.5-7.3-4.6.3-8 2.3-10.1 6.3-.4.7.1 1.1.6 1z"
        fill="var(--brand-emerald)"
      />
    </svg>
  )
}

export function Logo({
  className,
  href = '/',
  showTagline = false,
}: {
  className?: string
  href?: string
  showTagline?: boolean
}) {
  return (
    <Link
      href={href}
      className={cn('group flex items-center gap-2.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none rounded-xl', className)}
      aria-label="OffersLanka home"
    >
      <LogoMark className="size-9 transition-transform group-hover:-rotate-3" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-extrabold tracking-tight">
          <span className="text-foreground">Offers</span>
          <span className="text-primary">Lanka</span>
        </span>
        {showTagline && (
          <span className="mt-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            Card offers, simplified
          </span>
        )}
      </span>
    </Link>
  )
}
