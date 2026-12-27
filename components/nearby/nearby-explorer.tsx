'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { ArrowRight, Crosshair, Loader2, MapPin, Wifi } from 'lucide-react'
import { DiscountTicket } from '@/components/offer/discount-ticket'
import { CompareButton } from '@/components/offer/compare-button'
import { SaveButton } from '@/components/offer/save-button'
import type { MapMarker } from '@/components/nearby/nearby-map'
import { haversineKm } from '@/lib/calculations'
import { discountHeadline, offerTiming, timingLabel } from '@/lib/offers'
import { formatDate } from '@/lib/format'
import type { OfferListItem } from '@/types'
import { cn } from '@/lib/utils'

const NearbyMap = dynamic(() => import('@/components/nearby/nearby-map'), {
  ssr: false,
  loading: () => <div className="h-[420px] w-full animate-pulse rounded-2xl border border-border bg-muted" />,
})

export type NearbyPoint = { lat: number; lng: number; label: string; address: string | null }
export type NearbyOffer = OfferListItem & { points: NearbyPoint[] }
export type NearbyCity = { id: string; slug: string; name: string; latitude: number; longitude: number; districtName: string }

const RADII = [1, 5, 10, 25, 50]

export function NearbyExplorer({
  offers,
  cities,
  initialCity,
  signedIn,
  savedIds,
}: {
  offers: NearbyOffer[]
  cities: NearbyCity[]
  initialCity?: string
  signedIn: boolean
  savedIds: string[]
}) {
  const savedSet = useMemo(() => new Set(savedIds), [savedIds])
  const [citySlug, setCitySlug] = useState(initialCity && cities.some((c) => c.slug === initialCity) ? initialCity : (cities[0]?.slug ?? ''))
  const [radius, setRadius] = useState(10)
  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(null)
  const [locating, setLocating] = useState(false)
  const [locError, setLocError] = useState<string | null>(null)

  const city = cities.find((c) => c.slug === citySlug) ?? cities[0]
  const center = useMemo(
    () => (userLoc ? { lat: userLoc.lat, lng: userLoc.lng } : { lat: city?.latitude ?? 6.9271, lng: city?.longitude ?? 79.8612 }),
    [userLoc, city],
  )

  const onlineOffers = useMemo(() => offers.filter((o) => o.online_only), [])

  const nearby = useMemo(() => {
    const rows = offers
      .filter((o) => !o.online_only)
      .map((offer) => {
        const origin = { latitude: center.lat, longitude: center.lng }
        const withDistance = offer.points
          .map((point) => ({ ...point, distance: haversineKm(origin, { latitude: point.lat, longitude: point.lng }) }))
          .sort((a, b) => a.distance - b.distance)
        const nearest = withDistance[0]
        if (!nearest || nearest.distance > radius) return null
        return { offer, nearest, points: withDistance.filter((p) => p.distance <= radius) }
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row))
      .sort((a, b) => a.nearest.distance - b.nearest.distance)
    return rows
  }, [offers, center, radius])

  const markers = useMemo<MapMarker[]>(
    () =>
      nearby.map((row) => ({
        id: row.offer.id,
        lat: row.nearest.lat,
        lng: row.nearest.lng,
        label: `${row.offer.merchant_name} — ${row.nearest.label}`,
        sublabel: row.offer.title,
        href: `/offers/${row.offer.slug}`,
      })),
    [nearby],
  )

  function locateMe() {
    if (!('geolocation' in navigator)) {
      setLocError('Location is not supported by this browser.')
      return
    }
    setLocating(true)
    setLocError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setLocating(false)
      },
      () => {
        setLocError('We could not access your location. Check your browser permission or pick a city instead.')
        setLocating(false)
      },
      { enableHighAccuracy: false, timeout: 8000 },
    )
  }

  const placeLabel = userLoc ? 'your location' : city?.name ?? 'Colombo'

  return (
    <div>
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:flex-wrap sm:items-center">
        <label className="flex items-center gap-2 text-sm">
          <MapPin className="size-4 text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">City</span>
          <select
            value={citySlug}
            onChange={(e) => {
              setCitySlug(e.target.value)
              setUserLoc(null)
            }}
            className="h-10 rounded-lg border border-border bg-background px-2.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {cities.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name} · {c.districtName}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={locateMe}
          disabled={locating}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
        >
          {locating ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Crosshair className="size-4" aria-hidden="true" />}
          {userLoc ? 'Location detected' : 'Use my location'}
        </button>

        <div className="flex items-center gap-1.5 sm:ml-auto" role="group" aria-label="Search radius">
          {RADII.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={radius === r}
              onClick={() => setRadius(r)}
              className={cn(
                'h-9 rounded-lg border px-2.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                radius === r ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:bg-muted',
              )}
            >
              {r} km
            </button>
          ))}
        </div>
      </div>

      {locError && (
        <p role="alert" className="mt-3 rounded-xl border border-warning/30 bg-warning-soft px-3.5 py-2.5 text-sm text-warning">
          {locError}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.05fr]">
        <section aria-label="Nearby offers">
          <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
            <span className="font-semibold text-foreground tabular-nums">{nearby.length}</span> offers within {radius} km of{' '}
            <span className="font-medium text-foreground">{placeLabel}</span>
          </p>

          {nearby.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
              <p className="text-sm font-medium">Nothing within {radius} km of {placeLabel}</p>
              <p className="mt-1 text-xs text-muted-foreground">Try widening the radius or choosing another city.</p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {nearby.map(({ offer, nearest }) => {
                const timing = offerTiming(offer.start_date, offer.end_date)
                const headline = discountHeadline(offer)
                return (
                  <li
                    key={offer.id}
                    className="relative flex items-stretch gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:border-primary/40"
                  >
                    <DiscountTicket offer={offer} size="sm" className="w-20 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-muted-foreground">{offer.merchant_name}</p>
                      <h3 className="line-clamp-2 text-sm leading-snug font-semibold">
                        <Link href={`/offers/${offer.slug}`} className="hover:text-primary">
                          <span className="absolute inset-0" aria-hidden="true" />
                          {offer.title}
                        </Link>
                      </h3>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                        <span className="font-semibold text-primary">{nearest.distance} km away</span>
                        <span>{nearest.label}</span>
                        <span className={cn(timing.endsSoon && 'font-medium text-warning')}>
                          {timingLabel(timing)} · ends {formatDate(offer.end_date)}
                        </span>
                      </p>
                    </div>
                    <div className="relative z-10 flex shrink-0 flex-col items-center justify-center gap-1">
                      <SaveButton offerId={offer.id} initialSaved={savedSet.has(offer.id)} signedIn={signedIn} />
                      <CompareButton
                        entry={{ id: offer.id, slug: offer.slug, title: offer.title, merchant: offer.merchant_name, stub: `${headline.value} ${headline.label}` }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {onlineOffers.length > 0 && (
            <div className="mt-8">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                <Wifi className="size-4 text-primary" aria-hidden="true" />
                Available online
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">These offers work from anywhere — no branch visit required.</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {onlineOffers.slice(0, 8).map((offer) => (
                  <li key={offer.id}>
                    <Link
                      href={`/offers/${offer.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium transition-colors hover:border-primary/50 hover:text-primary"
                    >
                      {offer.merchant_name}
                      <ArrowRight className="size-3" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <NearbyMap center={center} markers={markers} />
          <p className="mt-2 text-xs text-muted-foreground">
            {markers.length} branch{markers.length === 1 ? '' : 'es'} shown on the map. Markers show the nearest branch for each
            offer within {radius} km. Map data © OpenStreetMap contributors.
          </p>
        </div>
      </div>
    </div>
  )
}
