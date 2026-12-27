import type { Metadata } from 'next'
import Link from 'next/link'
import { Calculator } from 'lucide-react'
import { CalculatorTabs } from '@/components/calculator/calculator-tabs'

export const metadata: Metadata = {
  title: 'Savings & installment calculators',
  description:
    'Work out what a card offer saves you, and compare 0% interest, flat-rate and reducing-balance installment plans before you pay.',
  alternates: { canonical: '/calculator' },
}

export default async function CalculatorPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const { tab } = await searchParams

  return (
    <div className="page-container py-8 sm:py-10">
      <header className="max-w-3xl">
        <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          <Calculator className="size-3.5" aria-hidden="true" />
          Tools
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Calculators</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Two tools in one place: check what a discount really saves after caps and minimum spend, and compare
          installment methods side by side.
        </p>
      </header>

      <div className="mt-7">
        <CalculatorTabs initialTab={tab === 'installment' ? 'installment' : 'savings'} />
      </div>

      <p className="mt-8 text-xs leading-relaxed text-muted-foreground">
        Calculations are estimates for planning. Bank statements and merchant receipts are always final. Browse{' '}
        <Link href="/explore" className="font-medium text-primary hover:underline">
          live offers
        </Link>{' '}
        to use real terms in the calculators above.
      </p>
    </div>
  )
}
