import Link from 'next/link'
import { SlidersHorizontal, X } from 'lucide-react'
import { buildExploreHref, type ExploreQuery } from '@/lib/search-params'
import type { Bank, Category, City, District } from '@/types'
import { cn } from '@/lib/utils'

const selectClass =
  'h-10 w-full rounded-lg border border-border bg-card px-2.5 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
const labelClass = 'mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase'

export function FilterPanel({
  query,
  banks,
  categories,
  districts,
  cities,
  signedIn,
  hasCards,
}: {
  query: ExploreQuery
  banks: Bank[]
  categories: Category[]
  districts: District[]
  cities: City[]
  signedIn: boolean
  hasCards: boolean
}) {
  const citiesByDistrict = new Map<string, City[]>()
  for (const city of cities) {
    const list = citiesByDistrict.get(city.district_id) ?? []
    list.push(city)
    citiesByDistrict.set(city.district_id, list)
  }

  const checkboxClass = 'size-4 rounded border-border accent-[var(--primary)]'
  const hasAdvanced = Boolean(
    query.cardKind ||
      query.network ||
      query.discountType ||
      query.min ||
      query.budget ||
      query.city ||
      query.valid ||
      query.expiring ||
      query.verified ||
      query.online ||
      query.installments ||
      query.cashback ||
      query.upcoming ||
      query.mycards,
  )

  const content = (
    <form action="/explore" method="get" className="space-y-5">
      {query.sort && <input type="hidden" name="sort" value={query.sort} />}

      <div>
        <label htmlFor="f-q" className={labelClass}>
          Keyword
        </label>
        <input
          id="f-q"
          name="q"
          type="search"
          defaultValue={query.q ?? ''}
          placeholder="e.g. dining, cashback, Visa"
          className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        />
      </div>

      <div>
        <label htmlFor="f-bank" className={labelClass}>
          Bank
        </label>
        <select id="f-bank" name="bank" defaultValue={query.bank ?? ''} className={selectClass}>
          <option value="">All banks</option>
          {banks.map((b) => (
            <option key={b.id} value={b.slug}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="f-category" className={labelClass}>
          Category
        </label>
        <select id="f-category" name="category" defaultValue={query.category ?? ''} className={selectClass}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="f-district" className={labelClass}>
          District
        </label>
        <select id="f-district" name="district" defaultValue={query.district ?? ''} className={selectClass}>
          <option value="">Anywhere in Sri Lanka</option>
          {districts.map((d) => (
            <option key={d.id} value={d.slug}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      <details open={hasAdvanced || undefined} className="rounded-xl border border-border bg-background/60">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-3 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
          <span>More filters</span>
          <span className="text-xs font-normal text-muted-foreground">{hasAdvanced ? 'Applied' : 'Optional'}</span>
        </summary>
        <div className="space-y-5 border-t border-border p-3.5">
      <fieldset>
        <legend className={labelClass}>Card type</legend>
        <div className="grid grid-cols-2 gap-2">
          <select aria-label="Card type" name="card" defaultValue={query.cardKind ?? ''} className={selectClass}>
            <option value="">Any type</option>
            <option value="credit">Credit</option>
            <option value="debit">Debit</option>
            <option value="prepaid">Prepaid</option>
          </select>
          <select aria-label="Card network" name="network" defaultValue={query.network ?? ''} className={selectClass}>
            <option value="">Any</option>
            <option value="visa">Visa</option>
            <option value="mastercard">Mastercard</option>
            <option value="amex">Amex</option>
          </select>
        </div>
      </fieldset>

      <div>
        <label htmlFor="f-type" className={labelClass}>
          Offer type
        </label>
        <select id="f-type" name="type" defaultValue={query.discountType ?? ''} className={selectClass}>
          <option value="">All offers</option>
          <option value="percentage">Percentage discount</option>
          <option value="fixed">Flat amount off</option>
          <option value="cashback">Cashback</option>
          <option value="installment">Installment plan</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="f-min" className={labelClass}>
            Min. discount
          </label>
          <select id="f-min" name="min" defaultValue={query.min ? String(query.min) : ''} className={selectClass}>
            <option value="">Any</option>
            <option value="10">10%+</option>
            <option value="15">15%+</option>
            <option value="20">20%+</option>
            <option value="30">30%+</option>
          </select>
        </div>
        <div>
          <label htmlFor="f-budget" className={labelClass}>
            Max. min. spend
          </label>
          <input
            id="f-budget"
            name="budget"
            type="number"
            min={0}
            step={500}
            inputMode="numeric"
            defaultValue={query.budget ? String(query.budget) : ''}
            placeholder="Rs."
            className="h-10 w-full rounded-lg border border-border bg-card px-2.5 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="f-city" className={labelClass}>
          City
        </label>
        <select id="f-city" name="city" defaultValue={query.city ?? ''} className={selectClass}>
          <option value="">All cities</option>
          {districts.map((d) => {
            const list = citiesByDistrict.get(d.id) ?? []
            if (list.length === 0) return null
            return (
              <optgroup key={d.id} label={d.name}>
                {list.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            )
          })}
        </select>
      </div>

      <div>
        <label htmlFor="f-valid" className={labelClass}>
          Valid on
        </label>
        <select id="f-valid" name="valid" defaultValue={query.valid ?? ''} className={selectClass}>
          <option value="">Any day</option>
          <option value="today">Today</option>
          <option value="tomorrow">Tomorrow</option>
          <option value="weekend">This weekend</option>
        </select>
      </div>

      <div>
        <label htmlFor="f-expiring" className={labelClass}>
          Expiring within
        </label>
        <select id="f-expiring" name="expiring" defaultValue={query.expiring ? String(query.expiring) : ''} className={selectClass}>
          <option value="">No limit</option>
          <option value="3">3 days</option>
          <option value="7">7 days</option>
          <option value="14">14 days</option>
          <option value="30">30 days</option>
        </select>
      </div>

      <fieldset className="space-y-2.5">
        <legend className={labelClass}>Quick filters</legend>
        {[
          { name: 'verified', label: 'Verified offers only', checked: query.verified },
          { name: 'online', label: 'Works online', checked: query.online },
          { name: 'installments', label: 'Installment offers', checked: query.installments },
          { name: 'cashback', label: 'Cashback offers', checked: query.cashback },
          { name: 'upcoming', label: 'Include upcoming', checked: query.upcoming },
        ].map((item) => (
          <label key={item.name} className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" name={item.name} value="1" defaultChecked={Boolean(item.checked)} className={checkboxClass} />
            {item.label}
          </label>
        ))}
        {signedIn && hasCards && (
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" name="mycards" value="1" defaultChecked={Boolean(query.mycards)} className={checkboxClass} />
            Only offers my cards qualify for
          </label>
        )}
      </fieldset>
        </div>
      </details>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="submit"
          className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Apply filters
        </button>
        <Link
          href="/explore"
          className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-3.5 text-sm font-semibold transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Clear
        </Link>
      </div>
    </form>
  )

  return (
    <aside aria-label="Filters">
      {/* Mobile disclosure */}
      <details className="rounded-2xl border border-border bg-card lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3.5 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden="true" />
            Filters
          </span>
          <span className="text-xs text-muted-foreground">Show / hide</span>
        </summary>
        <div className="border-t border-border p-4">{content}</div>
      </details>

      <div className="hidden rounded-2xl border border-border bg-card p-5 lg:block">
        <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold">
          <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden="true" />
          Filters
        </h2>
        {content}
      </div>
    </aside>
  )
}

export type ActiveChip = { key: keyof ExploreQuery; label: string }

export function ActiveFilterChips({ query, chips }: { query: ExploreQuery; chips: ActiveChip[] }) {
  if (chips.length === 0) return null
  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label="Active filters">
      {chips.map((chip) => {
        const next: ExploreQuery = { ...query, page: 1 }
        delete next[chip.key]
        return (
          <li key={chip.key}>
            <Link
              href={buildExploreHref(next)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border border-border bg-card py-1 pr-2 pl-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              )}
            >
              {chip.label}
              <X className="size-3 text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">Remove filter</span>
            </Link>
          </li>
        )
      })}
      <li>
        <Link href="/explore" className="px-1 text-xs font-medium text-primary hover:underline">
          Clear all
        </Link>
      </li>
    </ul>
  )
}
