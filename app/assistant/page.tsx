import type { Metadata } from 'next'
import Link from 'next/link'
import { BadgeCheck, Calculator, Database, FileText, Sparkles } from 'lucide-react'
import { AssistantChat } from '@/components/assistant/assistant-chat'

export const metadata: Metadata = {
  title: 'AI offer assistant',
  description:
    'Ask in plain English which card offer fits your wallet, amount and location. The assistant answers only from live OffersLanka data and links its sources.',
  alternates: { canonical: '/assistant' },
}

export default function AssistantPage() {
  return (
    <div className="page-container py-8 sm:py-10">
      <header className="max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full bg-ai-soft px-3 py-1 text-xs font-semibold tracking-wide text-ai uppercase">
          <Sparkles className="size-3.5" aria-hidden="true" />
          AI assistant
        </p>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          Ask about card offers in plain language
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Tell the assistant what you want to buy, how much you plan to spend, or which card you hold. It queries live
          offers, details, installment plans and the calculators — then answers with links to every offer it mentions.
        </p>
      </header>

      <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_19rem]">
        <AssistantChat />

        <aside className="space-y-4">
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-display text-base font-bold">What it can do</h2>
            <ul className="mt-3 space-y-3 text-sm text-muted-foreground">
              <li className="flex gap-2.5">
                <Database className="mt-0.5 size-4 shrink-0 text-ai" aria-hidden="true" />
                <span>
                  <span className="font-medium text-foreground">Search live offers</span> by merchant, bank, category, city, card
                  type, discount size or budget.
                </span>
              </li>
              <li className="flex gap-2.5">
                <FileText className="mt-0.5 size-4 shrink-0 text-ai" aria-hidden="true" />
                <span>
                  <span className="font-medium text-foreground">Read full offer terms</span> — caps, minimum spend, eligible
                  cards, branches, verification and demo flags.
                </span>
              </li>
              <li className="flex gap-2.5">
                <Calculator className="mt-0.5 size-4 shrink-0 text-ai" aria-hidden="true" />
                <span>
                  <span className="font-medium text-foreground">Compare and calculate</span> savings or installment plans with
                  the same formulas as the calculators.
                </span>
              </li>
              <li className="flex gap-2.5">
                <BadgeCheck className="mt-0.5 size-4 shrink-0 text-ai" aria-hidden="true" />
                <span>
                  <span className="font-medium text-foreground">Check your cards</span> when you are signed in, so it can tell
                  you whether an offer matches your wallet.
                </span>
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-display text-base font-bold">Ground rules</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
              <li>It only answers from our database — it never invents offers or terms.</li>
              <li>Every offer it mentions is linked so you can check the source yourself.</li>
              <li>Demo offers are flagged as fictional sample data.</li>
              <li>It is not financial advice — confirm terms with your bank or merchant.</li>
            </ul>
            <p className="mt-4 text-xs text-muted-foreground">
              Prefer to browse manually?{' '}
              <Link href="/explore" className="font-medium text-primary hover:underline">
                Open Explore
              </Link>{' '}
              or{' '}
              <Link href="/calculator" className="font-medium text-primary hover:underline">
                use the calculators
              </Link>
              .
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}
