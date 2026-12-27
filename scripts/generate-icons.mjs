// Renders the PWA icon PNGs from app/icon.svg using sharp.
// Usage: node scripts/generate-icons.mjs
import sharp from 'sharp'
import { mkdirSync, readFileSync } from 'node:fs'

const svg = readFileSync('app/icon.svg')
mkdirSync('public/icons', { recursive: true })

await sharp(svg).resize(192, 192).png().toFile('public/icons/icon-192.png')
await sharp(svg).resize(512, 512).png().toFile('public/icons/icon-512.png')
await sharp(svg).resize(180, 180).png().toFile('public/icons/apple-icon-180.png')

const pad = Math.round(512 * 0.12)
const inner = 512 - pad * 2
const small = await sharp(svg).resize(inner, inner).png().toBuffer()
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#1D4ED8' } })
  .composite([{ input: small, top: pad, left: pad }])
  .png()
  .toFile('public/icons/icon-maskable-512.png')

console.log('Generated icons in public/icons')
