import { generateText } from 'ai'

/** Central model selection for assistant + extraction. Change via env if needed. */
export const AI_MODEL = process.env.ASSISTANT_MODEL || 'openai/gpt-5.4-mini'
export const EXTRACTION_MODEL = process.env.EXTRACTION_MODEL || 'openai/gpt-5.4-mini'

type GatewayStatus = { ok: boolean; checkedAt: number; reason?: string }
let cached: GatewayStatus | null = null

/**
 * Cheap availability probe for the Vercel AI Gateway. When the workspace has no
 * gateway credit, the assistant falls back to deterministic search answers and
 * the collector falls back to heuristic extraction instead of erroring out.
 */
export async function isGatewayAvailable(): Promise<boolean> {
  const ttl = cached?.ok ? 10 * 60_000 : 60_000
  if (cached && Date.now() - cached.checkedAt < ttl) return cached.ok

  try {
    await generateText({
      model: AI_MODEL,
      prompt: 'ping',
      maxOutputTokens: 1,
      temperature: 0,
      maxRetries: 0,
    })
    cached = { ok: true, checkedAt: Date.now() }
    return true
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    console.warn('[v0] AI Gateway unavailable, using fallback:', reason.slice(0, 200))
    cached = { ok: false, checkedAt: Date.now(), reason }
    return false
  }
}
