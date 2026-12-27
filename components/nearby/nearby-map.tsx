'use client'

import { useEffect, useRef } from 'react'
import 'leaflet/dist/leaflet.css'

export type MapMarker = {
  id: string
  lat: number
  lng: number
  label: string
  sublabel: string
  href: string
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] as string)
}

/**
 * Imperatively managed Leaflet map. Tiles come from OpenStreetMap (attribution
 * required); markers use a divIcon so no image assets are required.
 */
export default function NearbyMap({
  center,
  markers,
  height = 420,
}: {
  center: { lat: number; lng: number }
  markers: MapMarker[]
  height?: number
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<import('leaflet').Map | null>(null)
  const layerRef = useRef<import('leaflet').LayerGroup | null>(null)

  useEffect(() => {
    let cancelled = false

    async function init() {
      const L = (await import('leaflet')).default
      if (cancelled || !containerRef.current || mapRef.current) return

      const map = L.map(containerRef.current, {
        center: [center.lat, center.lng],
        zoom: 11,
        scrollWheelZoom: false,
        attributionControl: true,
      })
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map)

      mapRef.current = map
      layerRef.current = L.layerGroup().addTo(map)
      renderMarkers(L, map, markers)
    }

    function renderMarkers(L: typeof import('leaflet'), map: import('leaflet').Map, items: MapMarker[]) {
      if (!layerRef.current) return
      layerRef.current.clearLayers()
      const icon = L.divIcon({
        className: '',
        html: '<span style="display:block;width:16px;height:16px;border-radius:9999px;background:var(--primary);border:2px solid var(--card);box-shadow:0 2px 6px rgba(0,0,0,.35)"></span>',
        iconSize: [16, 16],
        iconAnchor: [8, 8],
        popupAnchor: [0, -10],
      })
      for (const marker of items) {
        L.marker([marker.lat, marker.lng], { icon, title: marker.label })
          .bindPopup(
            `<div style="min-width:180px;font-family:var(--font-sans)">
              <strong style="font-size:13px">${escapeHtml(marker.label)}</strong><br/>
              <span style="font-size:12px;opacity:.75">${escapeHtml(marker.sublabel)}</span><br/>
              <a href="${escapeHtml(marker.href)}" style="display:inline-block;margin-top:6px;font-size:12px;font-weight:600;color:var(--primary)">View offer</a>
            </div>`,
          )
          .addTo(layerRef.current)
      }
    }

    init()

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView([center.lat, center.lng], mapRef.current.getZoom(), { animate: true })
    }
  }, [center.lat, center.lng])

  useEffect(() => {
    let cancelled = false
    async function refresh() {
      const L = (await import('leaflet')).default
      const map = mapRef.current
      const layer = layerRef.current
      if (cancelled || !map || !layer) return
      layer.clearLayers()
      const icon = L.divIcon({
        className: '',
        html: '<span style="display:block;width:16px;height:16px;border-radius:9999px;background:var(--primary);border:2px solid var(--card);box-shadow:0 2px 6px rgba(0,0,0,.35)"></span>',
        iconSize: [16, 16],
        iconAnchor: [8, 8],
        popupAnchor: [0, -10],
      })
      for (const marker of markers) {
        L.marker([marker.lat, marker.lng], { icon, title: marker.label })
          .bindPopup(
            `<div style="min-width:180px;font-family:var(--font-sans)">
              <strong style="font-size:13px">${escapeHtml(marker.label)}</strong><br/>
              <span style="font-size:12px;opacity:.75">${escapeHtml(marker.sublabel)}</span><br/>
              <a href="${escapeHtml(marker.href)}" style="display:inline-block;margin-top:6px;font-size:12px;font-weight:600;color:var(--primary)">View offer</a>
            </div>`,
          )
          .addTo(layer)
      }
    }
    refresh()
    return () => {
      cancelled = true
    }
  }, [markers])

  useEffect(() => {
    return () => {
      mapRef.current?.remove()
      mapRef.current = null
      layerRef.current = null
    }
  }, [])

  return (
    <div
      ref={containerRef}
      role="application"
      aria-label="Map of nearby branches with card offers"
      className="w-full overflow-hidden rounded-2xl border border-border"
      style={{ height }}
    />
  )
}
