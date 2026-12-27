import { createBrowserClient } from '@supabase/ssr'

type BrowserClient = ReturnType<typeof createBrowserClient>

let browserClient: BrowserClient | undefined

/** Singleton browser client so auth state listeners stay in sync. */
export function createClient(): BrowserClient {
  if (!browserClient) {
    browserClient = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        // Secure cookies in production; not in dev so localhost and the preview proxy still work.
        cookieOptions: { secure: process.env.NODE_ENV === 'production' },
      },
    )
  }
  return browserClient
}
