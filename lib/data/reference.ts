import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { hideDemoData } from './demo'
import type { Bank, CardProduct, Category, City, District, Merchant } from '@/types'

export type ReferenceData = {
  banks: Bank[]
  cards: CardProduct[]
  categories: Category[]
  districts: District[]
  cities: City[]
  merchants: Merchant[]
}

/** Reference data is small and shared by most pages; cached per request. */
export const getReferenceData = cache(async (): Promise<ReferenceData> => {
  const supabase = await createClient()
  const hideDemo = await hideDemoData()

  let merchantsQuery = supabase
    .from('merchants')
    .select('id, slug, name, description, category_id, website, image_url, is_demo')
    .eq('is_active', true)
  if (hideDemo) merchantsQuery = merchantsQuery.eq('is_demo', false)

  const [banks, cards, categories, districts, cities, merchants] = await Promise.all([
    supabase.from('banks').select('id, slug, name, short_name, accent_color, website, is_active').order('name'),
    supabase
      .from('card_products')
      .select('id, bank_id, slug, name, kind, network, tier, is_active')
      .eq('is_active', true)
      .order('name'),
    supabase.from('categories').select('id, slug, name, name_si, name_ta, icon, sort_order').order('sort_order'),
    supabase.from('districts').select('id, slug, name').order('name'),
    supabase
      .from('cities')
      .select('id, district_id, slug, name, latitude, longitude')
      .order('name'),
    merchantsQuery.order('name'),
  ])

  return {
    banks: (banks.data ?? []) as Bank[],
    cards: (cards.data ?? []) as CardProduct[],
    categories: (categories.data ?? []) as Category[],
    districts: (districts.data ?? []) as District[],
    cities: ((cities.data ?? []) as City[]).map((c) => ({
      ...c,
      latitude: c.latitude === null ? null : Number(c.latitude),
      longitude: c.longitude === null ? null : Number(c.longitude),
    })),
    merchants: (merchants.data ?? []) as Merchant[],
  }
})
