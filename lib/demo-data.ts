/**
 * Fictional demo offers must never be served on the production site. Preview and
 * local development keep them available for design/QA work unless explicitly
 * disabled with ALLOW_DEMO_DATA=false.
 */
export function isProductionRuntime(): boolean {
  const vercelEnv = process.env.VERCEL_ENV
  if (vercelEnv) return vercelEnv === 'production'
  return process.env.NODE_ENV === 'production'
}

export function demoDataBlocked(): boolean {
  if (process.env.ALLOW_DEMO_DATA === 'true') return false
  if (process.env.ALLOW_DEMO_DATA === 'false') return true
  return isProductionRuntime()
}
