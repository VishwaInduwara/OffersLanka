// Applies a SQL file to the project's Supabase Postgres database.
// Usage: node scripts/run-sql.mjs supabase/migrations/0002_search_offers.sql
import pg from 'pg'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
try {
  for (const line of readFileSync(path.join(root, '.env.development.local'), 'utf8').split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
    if (m) process.env[m[1]] ??= m[2].replace(/^["']|["']$/g, '')
  }
} catch {}

const file = process.argv[2]
if (!file) {
  console.error('Usage: node scripts/run-sql.mjs <path-to-sql-file>')
  process.exit(1)
}

const url = new URL(process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL)
url.searchParams.delete('sslmode')
const client = new pg.Client({ connectionString: url.toString(), ssl: { rejectUnauthorized: false } })

await client.connect()
try {
  await client.query('begin')
  await client.query(readFileSync(path.resolve(root, file), 'utf8'))
  await client.query('commit')
  console.log(`Applied ${file}`)
} catch (e) {
  await client.query('rollback').catch(() => {})
  console.error('SQL ERROR:', e.message, e.detail ?? '')
  process.exitCode = 1
} finally {
  await client.end()
}
