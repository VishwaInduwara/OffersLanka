import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { buildExploreHref, type ExploreQuery } from '@/lib/search-params'
import { cn } from '@/lib/utils'

function pageList(page: number, pageCount: number): Array<number | 'gap'> {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1)
  const pages = new Set<number>([1, pageCount, page - 1, page, page + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b)
  const out: Array<number | 'gap'> = []
  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i]
    if (i > 0 && current - sorted[i - 1] > 1) out.push('gap')
    out.push(current)
  }
  return out
}

export function Pagination({ query, page, pageCount }: { query: ExploreQuery; page: number; pageCount: number }) {
  if (pageCount <= 1) return null

  const linkClass =
    'inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-border bg-card px-3 text-sm font-medium transition-colors hover:border-primary/50 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={buildExploreHref({ ...query, page: page - 1 })} className={linkClass} aria-label="Previous page">
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span className={cn(linkClass, 'pointer-events-none opacity-40')} aria-hidden="true">
          <ChevronLeft className="size-4" />
        </span>
      )}

      {pageList(page, pageCount).map((item, index) =>
        item === 'gap' ? (
          <span key={`gap-${index}`} className="px-1 text-sm text-muted-foreground">
            …
          </span>
        ) : (
          <Link
            key={item}
            href={buildExploreHref({ ...query, page: item })}
            aria-current={item === page ? 'page' : undefined}
            className={cn(
              linkClass,
              item === page && 'border-primary bg-primary text-primary-foreground hover:text-primary-foreground',
            )}
          >
            {item}
          </Link>
        ),
      )}

      {page < pageCount ? (
        <Link href={buildExploreHref({ ...query, page: page + 1 })} className={linkClass} aria-label="Next page">
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span className={cn(linkClass, 'pointer-events-none opacity-40')} aria-hidden="true">
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  )
}
