export const CURRENCY_PREFIX = 'Rs.'

export function formatCurrency(value: number | string | null | undefined, options?: { decimals?: boolean }): string {
  if (value === null || value === undefined || value === '') return '—'
  const n = typeof value === 'string' ? Number(value) : value
  if (!Number.isFinite(n)) return '—'
  const decimals = options?.decimals ?? !Number.isInteger(n)
  return `${CURRENCY_PREFIX} ${n.toLocaleString('en-LK', {
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  })}`
}

export function formatNumber(value: number): string {
  return value.toLocaleString('en-LK')
}

export function formatPercent(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return '—'
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  return `${Number.isInteger(n) ? n : n.toFixed(1)}%`
}

const DATE_FMT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Colombo' })

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—'
  const d = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(d.getTime())) return '—'
  return DATE_FMT.format(d)
}

/**
 * Calendar-date helpers that always work in Sri Lanka time, independent of the
 * viewer's device timezone. Accepts 'YYYY-MM-DD' or ISO timestamps.
 */
export function todayInColombo(now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + 5.5 * 60 * 60 * 1000)
  return shifted.toISOString().slice(0, 10)
}

export function calendarDay(value: string | Date): string {
  if (typeof value === 'string') return value.slice(0, 10)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(value)
}

export function daysBetween(fromDay: string, toDay: string): number {
  const a = Date.parse(`${fromDay}T00:00:00Z`)
  const b = Date.parse(`${toDay}T00:00:00Z`)
  return Math.round((b - a) / 86_400_000)
}

export function daysRemaining(endDate: string, now: Date = new Date()): number {
  return daysBetween(todayInColombo(now), calendarDay(endDate))
}

export function relativeTime(value: string | Date | null | undefined, now: Date = new Date()): string {
  if (!value) return '—'
  const d = typeof value === 'string' ? new Date(value) : value
  const diff = now.getTime() - d.getTime()
  const mins = Math.round(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} d ago`
  return formatDate(d)
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const WEEKDAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function describeWeekdays(days: number[] | null | undefined): string {
  if (!days || days.length === 0 || days.length === 7) return 'Every day'
  const set = new Set(days)
  if (set.size === 5 && [1, 2, 3, 4, 5].every((d) => set.has(d))) return 'Weekdays only'
  if (set.size === 2 && set.has(0) && set.has(6)) return 'Weekends only'
  return [...set].sort((a, b) => a - b).map((d) => WEEKDAY_LABELS[d]).join(', ')
}
