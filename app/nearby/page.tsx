import type { Metadata } from 'next'
import { NearbyExplorer, type NearbyCity, type NearbyOffer } from '@/components/nearby/nearby-explorer'
import { getAuthContext } from '@/lib/auth'
import { getSavedOfferIds, searchOffers } from '@/lib/data/offers'
import { getReferenceData } from '@/lib/data/reference'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Offers near you',
  description:
    'Find card offers with participating branches near you. Pick a city or share your location to see offers within 1–50 km.',
  alternates: { canonical: '/nearby' },
}

type BranchRow = {
  id: string
  merchant_id: string
  name: string
  address: string | null
  latitude: number | null
  longitude: number | null
}

export default async function NearbyPage({
  searchParams,
}: {
  searchParams: Promise<{ city?: string }>
}) {
  const { city } = await searchParams
  const [ref, ctx, results] = await Promise.all([getReferenceData(), getAuthContext(), searchOffers({ perPage: 48 })])

  const supabase = await createClient()
  const [{ data: branchData }, savedIds] = await Promise.all([
    supabase.from('merchant_branches').select('id, merchant_id, name, address, latitude, longitude').eq('is_active', true),
    ctx ? getSavedOfferIds(ctx.user.id) : Promise.resolve([]),
  ])

  const branchesByMerchant = new Map<string, { lat: number; lng: number; label: string; address: string | null }[]>()
  for (const row of (branchData ?? []) as BranchRow[]) {
    if (row.latitude === null || row.longitude === null) continue
    const list = branchesByMerchant.get(row.merchant_id) ?? []
    list.push({
      lat: Number(row.latitude),
      lng: Number(row.longitude),
      label: row.name,
      address: row.address ?? null,
    })
    branchesByMerchant.set(row.merchant_id, list)
  }

  const merchantIdBySlug = new Map(ref.merchants.map((m) => [m.slug, m.id]))
  const districtById = new Map(ref.districts.map((d) => [d.id, d.name]))

  const offers: NearbyOffer[] = results.items.map((offer) => ({
    ...offer,
    points: branchesByMerchant.get(merchantIdBySlug.get(offer.merchant_slug) ?? '') ?? [],
  }))

  const cities: NearbyCity[] = ref.cities
    .filter((c) => c.latitude !== null && c.longitude !== null)
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      latitude: Number(c.latitude),
      longitude: Number(c.longitude),
      districtName: districtById.get(c.district_id) ?? '',
    }))
    .sort((a, b) => (a.slug === 'colombo' ? -1 : b.slug === 'colombo' ? 1 : a.name.localeCompare(b.name)))

  return (
    <div className="page-container py-8 sm:py-10">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Near me</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Card offers near you</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Choose your city (or share your location) and set a radius. We show the nearest participating branch for every
          offer, plus online offers you can use anywhere.
        </p>
      </header>

      <div className="mt-7">
        <NearbyExplorer
          offers={offers}
          cities={cities}
          initialCity={city}
          signedIn={Boolean(ctx)}
          savedIds={savedIds}
        />
      </div>
    </div>
  )
}
