import type { MetadataRoute } from 'next'
import { createClient } from '@supabase/supabase-js'
import { BRAND } from '@/lib/brand'
import { todayInColombo } from '@/lib/format'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = BRAND.url
  const staticPaths: Array<[string, MetadataRoute.Sitemap[number]['changeFrequency'], number]> = [
    ['/', 'daily', 1],
    ['/explore', 'daily', 0.9],
    ['/banks', 'weekly', 0.8],
    ['/merchants', 'weekly', 0.8],
    ['/categories', 'weekly', 0.7],
    ['/nearby', 'weekly', 0.6],
    ['/calculator', 'monthly', 0.6],
    ['/compare', 'monthly', 0.4],
    ['/assistant', 'monthly', 0.5],
    ['/help', 'monthly', 0.4],
    ['/contact', 'yearly', 0.3],
    ['/privacy', 'yearly', 0.2],
    ['/terms', 'yearly', 0.2],
    ['/disclaimer', 'yearly', 0.2],
  ]

  const entries: MetadataRoute.Sitemap = staticPaths.map(([path, changeFrequency, priority]) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency,
    priority,
  }))

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return entries

  try {
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    const [banks, merchants, categories, offers] = await Promise.all([
      supabase.from('banks').select('slug').eq('is_active', true),
      supabase.from('merchants').select('slug').eq('is_active', true).eq('is_demo', false),
      supabase.from('categories').select('slug'),
      supabase.from('offers').select('slug, updated_at').eq('status', 'published').eq('is_demo', false).gte('end_date', todayInColombo()).limit(500),
    ])

    for (const row of (banks.data ?? []) as { slug: string }[]) {
      entries.push({ url: `${base}/banks/${row.slug}`, changeFrequency: 'weekly', priority: 0.7 })
    }
    for (const row of (merchants.data ?? []) as { slug: string }[]) {
      entries.push({ url: `${base}/merchants/${row.slug}`, changeFrequency: 'weekly', priority: 0.6 })
    }
    for (const row of (categories.data ?? []) as { slug: string }[]) {
      entries.push({ url: `${base}/categories/${row.slug}`, changeFrequency: 'weekly', priority: 0.6 })
    }
    for (const row of (offers.data ?? []) as { slug: string; updated_at: string }[]) {
      entries.push({
        url: `${base}/offers/${row.slug}`,
        lastModified: new Date(row.updated_at),
        changeFrequency: 'daily',
        priority: 0.8,
      })
    }
  } catch (error) {
    console.error('[v0] sitemap generation fallback:', error instanceof Error ? error.message : String(error))
  }

  return entries
}
