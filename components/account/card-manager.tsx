'use client'

import { useEffect, useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { CreditCard, Loader2, Plus, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { addCardAction, removeCardAction, setPreferredCardAction } from '@/app/actions/cards'
import { Badge } from '@/components/ui/badge'
import type { Bank, CardKind, CardNetwork, CardProduct } from '@/types'
import { cn } from '@/lib/utils'

type OwnedCard = {
  id: string
  card_product_id: string
  is_preferred: boolean
}

const KIND_LABELS: Record<CardKind, string> = { credit: 'Credit', debit: 'Debit', prepaid: 'Prepaid' }
const NETWORK_LABELS: Record<CardNetwork, string> = { visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', other: 'Card' }

export function CardManager({
  banks,
  cards,
  owned,
  preferredId,
}: {
  banks: Bank[]
  cards: CardProduct[]
  owned: OwnedCard[]
  preferredId: string | null
}) {
  const router = useRouter()
  const [ownedRows, setOwnedRows] = useState(owned)
  const [preferred, setPreferredId] = useState(preferredId)
  const [bankFilter, setBankFilter] = useState(banks[0]?.id ?? '')
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  // After router.refresh(), reconcile local optimistic state with the persisted rows.
  useEffect(() => {
    setOwnedRows(owned)
    setPreferredId(preferredId)
  }, [owned, preferredId])

  const bankById = useMemo(() => new Map(banks.map((b) => [b.id, b])), [banks])
  const productById = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards])
  const ownedProductIds = useMemo(() => new Set(ownedRows.map((r) => r.card_product_id)), [ownedRows])

  const available = cards.filter((c) => c.bank_id === bankFilter && !ownedProductIds.has(c.id))
  const activeBank = bankById.get(bankFilter)

  function run(id: string, fn: () => Promise<{ ok: boolean; error?: string }>, onSuccess?: () => void) {
    setPendingId(id)
    startTransition(async () => {
      const result = await fn()
      setPendingId(null)
      if (!result.ok) {
        toast.error(result.error ?? 'Something went wrong. Please try again.')
        return
      }
      onSuccess?.()
      router.refresh()
    })
  }

  function addCard(product: CardProduct) {
    run(`add-${product.id}`, () => addCardAction({ id: product.id }), () => {
      setOwnedRows((rows) => [...rows, { id: `temp-${product.id}`, card_product_id: product.id, is_preferred: false }])
      toast.success(`${product.name} added to your wallet`)
      // Refresh server data then replace optimistic rows with persisted rows.
      router.refresh()
    })
  }

  function removeCard(rowId: string, productId: string) {
    if (rowId.startsWith('temp-')) {
      toast.info('Hold on a moment while the card finishes saving.')
      return
    }
    run(`remove-${rowId}`, () => removeCardAction({ id: rowId }), () => {
      setOwnedRows((rows) => rows.filter((r) => r.id !== rowId))
      if (preferred === rowId) setPreferredId(null)
      toast.success(`${productById.get(productId)?.name ?? 'Card'} removed`)
    })
  }

  function makePreferred(rowId: string) {
    run(`pref-${rowId}`, () => setPreferredCardAction({ id: rowId }), () => {
      setPreferredId(rowId)
      toast.success('Preferred card updated')
    })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <section aria-labelledby="wallet-heading" className="rounded-2xl border border-border bg-card p-5">
        <h2 id="wallet-heading" className="font-display text-lg font-bold">
          Your wallet <span className="text-muted-foreground tabular-nums">({ownedRows.length})</span>
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          These cards are used to match offers. We only store the card product — never your card number, CVV or PIN.
        </p>

        {ownedRows.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center">
            <CreditCard className="mx-auto size-6 text-muted-foreground" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium">No cards added yet</p>
            <p className="mt-1 text-xs text-muted-foreground">Pick your bank on the right to add a card.</p>
          </div>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {ownedRows.map((row) => {
              const product = productById.get(row.card_product_id)
              if (!product) return null
              const bank = bankById.get(product.bank_id)
              const isPreferred = preferred === row.id
              const busy = pendingId?.endsWith(row.id)
              return (
                <li
                  key={row.id}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border px-3.5 py-3',
                    isPreferred ? 'border-primary bg-accent' : 'border-border bg-background',
                  )}
                >
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold text-white"
                    style={{ backgroundColor: bank?.accent_color ?? undefined }}
                    aria-hidden="true"
                  >
                    {bank?.short_name.slice(0, 3).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{product.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {bank?.name} · {KIND_LABELS[product.kind]} · {NETWORK_LABELS[product.network]}
                      {product.tier ? ` · ${product.tier}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => makePreferred(row.id)}
                    disabled={Boolean(pendingId) || isPreferred}
                    aria-label={isPreferred ? 'Preferred card' : `Make ${product.name} my preferred card`}
                    title={isPreferred ? 'Preferred card' : 'Make preferred'}
                    className={cn(
                      'inline-flex size-8 items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                      isPreferred ? 'text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <Star className={cn('size-4', isPreferred && 'fill-current')} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCard(row.id, row.card_product_id)}
                    disabled={Boolean(pendingId)}
                    aria-label={`Remove ${product.name}`}
                    title="Remove card"
                    className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive-soft hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Trash2 className="size-4" aria-hidden="true" />}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="add-heading" className="rounded-2xl border border-border bg-card p-5">
        <h2 id="add-heading" className="font-display text-lg font-bold">Add a card</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Choose your bank, then the card product you hold. Card details change rarely, but you can remove them any time.
        </p>

        <label className="mt-4 block">
          <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase">Bank</span>
          <select
            value={bankFilter}
            onChange={(e) => setBankFilter(e.target.value)}
            className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {banks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>

        {activeBank && (
          <div className="mt-4">
            <div className="flex items-center gap-2">
              <span
                className="flex size-8 items-center justify-center rounded-lg text-[9px] font-bold text-white"
                style={{ backgroundColor: activeBank.accent_color ?? undefined }}
                aria-hidden="true"
              >
                {activeBank.short_name.slice(0, 3).toUpperCase()}
              </span>
              <p className="text-sm font-semibold">{activeBank.name}</p>
              <Badge tone="neutral" className="ml-auto">
                {available.length} available
              </Badge>
            </div>

            {available.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                You have already added every listed card from {activeBank.short_name}.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {available.map((product) => (
                  <li key={product.id} className="flex items-center gap-3 rounded-xl border border-border bg-background px-3.5 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {KIND_LABELS[product.kind]} · {NETWORK_LABELS[product.network]}
                        {product.tier ? ` · ${product.tier}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addCard(product)}
                      disabled={Boolean(pendingId)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold transition-colors hover:border-primary/50 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
                    >
                      {pendingId === `add-${product.id}` ? (
                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Plus className="size-3.5" aria-hidden="true" />
                      )}
                      Add
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
