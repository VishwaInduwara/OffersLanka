'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, getToolName, isTextUIPart, isToolUIPart, type UIMessage } from 'ai/ui'
import { ArrowUp, Bot, Loader2, RotateCcw, Search, Sparkles, Square, User } from 'lucide-react'
import { cn } from '@/lib/utils'

const TOOL_LABELS: Record<string, string> = {
  search_offers: 'Searched live offers',
  get_offer_details: 'Read offer details',
  list_reference_data: 'Checked banks, categories and cities',
  get_my_cards: 'Checked your saved cards',
  compare_offers: 'Compared offers for your amount',
  estimate_installment: 'Estimated installment terms',
  find_installment_plans: 'Looked up installment plans',
}

const SUGGESTIONS = [
  'Best grocery offers this weekend?',
  'I have a Sampath credit card — what dining deals can I use?',
  'Compare 0% installment phones under Rs. 100,000',
  'Any cashback offers I can use online?',
]

type OfferResult = { slug: string; title: string; merchant: string; deal: string; url: string }

function richText(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = []
  const pattern = /\[([^\]]+)\]\(([^)]+)\)/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let key = 0
  while ((match = pattern.exec(text))) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index))
    const [, label, href] = match
  if (href.startsWith('/')) {
      nodes.push(
        <Link key={key++} href={href} className="font-semibold text-primary underline underline-offset-2 hover:text-primary/80">
          {label}
        </Link>,
      )
    } else if (href.startsWith('https://') || href.startsWith('http://')) {
      nodes.push(
        <a key={key++} href={href} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-primary underline underline-offset-2">
          {label}
        </a>,
      )
    } else {
      nodes.push(label)
    }
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex))
  return nodes
}

function ToolPart({ part }: { part: Extract<UIMessage['parts'][number], { type: string }> }) {
  const toolName = getToolName(part as Parameters<typeof getToolName>[0])
  const state = (part as { state?: string }).state
  const output = (part as { output?: unknown }).output as { offers?: OfferResult[]; rows?: OfferResult[]; found?: boolean } | undefined
  const busy = state === 'input-streaming' || state === 'input-available' || state === 'partial-call' || state === 'call'

  const offers =
    output && Array.isArray(output.offers) ? output.offers : output && Array.isArray(output.rows) ? output.rows : null

  return (
    <div className="rounded-xl border border-border bg-background/70 px-3 py-2 text-xs">
      <p className="flex items-center gap-1.5 font-medium text-muted-foreground">
        {busy ? <Loader2 className="size-3 animate-spin" aria-hidden="true" /> : <Search className="size-3" aria-hidden="true" />}
        {TOOL_LABELS[toolName] ?? toolName}
      </p>
      {offers && offers.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {offers.slice(0, 4).map((offer) => (
            <li key={offer.slug}>
              <Link href={offer.url} className="font-semibold text-primary hover:underline">
                {offer.title}
              </Link>
              <span className="block text-muted-foreground">
                {offer.merchant}
                {offer.deal ? ` · ${offer.deal}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function AssistantChat() {
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const { messages, sendMessage, status, stop, error, regenerate } = useChat({
    transport: new DefaultChatTransport({ api: '/api/assistant' }),
  })

  const busy = status === 'submitted' || status === 'streaming'

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, busy])

  function submit(text: string) {
    const trimmed = text.trim()
    if (!trimmed || busy) return
    sendMessage({ text: trimmed })
    setInput('')
  }

  return (
    <div className="flex h-[34rem] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm sm:h-[38rem]">
      <div className="flex items-center gap-2 border-b border-border bg-ai-soft px-4 py-3">
        <span className="flex size-8 items-center justify-center rounded-xl tone-ai">
          <Sparkles className="size-4" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold text-ai-foreground">OffersLanka assistant</p>
          <p className="text-[11px] text-muted-foreground">Answers come from live offers — never invented</p>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5" role="log" aria-live="polite" aria-label="Conversation">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-ai-soft text-ai">
              <Bot className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-3 font-display text-lg font-bold">Ask about any card offer</h2>
            <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Try one of these, or ask in your own words. Sign in and add your cards for eligibility checks.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => submit(s)}
                  className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium transition-colors hover:border-ai/50 hover:text-ai focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => {
          const isUser = message.role === 'user'
          return (
            <div key={message.id} className={cn('flex gap-2.5', isUser ? 'justify-end' : 'justify-start')}>
              {!isUser && (
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg tone-ai">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                </span>
              )}
              <div
                className={cn(
                  'max-w-[85%] space-y-2 rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                  isUser ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground',
                )}
              >
                {message.parts.map((part, index) => {
                  if (isTextUIPart(part)) {
                    if (!part.text) return null
                    return (
                      <p key={index} className="whitespace-pre-wrap">
                        {isUser ? part.text : richText(part.text)}
                      </p>
                    )
                  }
                  if (isToolUIPart(part)) {
                    return <ToolPart key={index} part={part} />
                  }
                  return null
                })}
              </div>
              {isUser && (
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <User className="size-3.5" aria-hidden="true" />
                </span>
              )}
            </div>
          )
        })}

        {status === 'submitted' && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Looking up live offers…
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-xl border border-warning/30 bg-warning-soft px-3.5 py-3 text-sm leading-relaxed text-warning">
            The assistant could not answer just now. You can still{' '}
            <Link href="/explore" className="font-semibold underline">
              search offers on Explore
            </Link>{' '}
            or{' '}
            <button type="button" onClick={() => regenerate()} className="font-semibold underline">
              try again
            </button>
            .
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit(input)
        }}
        className="border-t border-border p-3"
      >
        <div className="flex items-end gap-2">
          <label htmlFor="assistant-input" className="sr-only">
            Ask the assistant
          </label>
          <textarea
            id="assistant-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                if (e.nativeEvent.isComposing || e.keyCode === 229) return
                e.preventDefault()
                submit(input)
              }
            }}
            rows={1}
            maxLength={600}
            placeholder="e.g. What is the best dining offer with my HNB card this weekend?"
            className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
          />
          {busy ? (
            <button
              type="button"
              onClick={() => stop()}
              aria-label="Stop generating"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-border text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <Square className="size-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
            >
              <ArrowUp className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span>AI can make mistakes — confirm terms with the bank or merchant before paying.</span>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => regenerate()}
              disabled={busy}
              className="inline-flex shrink-0 items-center gap-1 font-medium hover:text-foreground disabled:opacity-50"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Retry
            </button>
          )}
        </p>
      </form>
    </div>
  )
}
