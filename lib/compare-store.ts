// Client-only comparison tray state. Comparison is an ephemeral UI selection
// (like a shopping cart draft), not user data, so it lives in localStorage.
export const COMPARE_STORAGE_KEY = 'ol-compare-v2'
export const COMPARE_EVENT = 'ol-compare-change'
export const COMPARE_MAX = 4

export type CompareEntry = {
  id: string
  slug: string
  title: string
  merchant: string
  stub: string
}

export function readCompare(): CompareEntry[] {
  if (typeof window === 'undefined') return []
  try {
    const parsed = JSON.parse(window.localStorage.getItem(COMPARE_STORAGE_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((e): e is CompareEntry => e && typeof e.id === 'string' && typeof e.slug === 'string')
      .slice(0, COMPARE_MAX)
  } catch {
    return []
  }
}

function persist(entries: CompareEntry[]) {
  window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(entries.slice(0, COMPARE_MAX)))
  window.dispatchEvent(new Event(COMPARE_EVENT))
}

export function toggleCompare(entry: CompareEntry): { added: boolean; full: boolean } {
  const current = readCompare()
  if (current.some((e) => e.id === entry.id)) {
    persist(current.filter((e) => e.id !== entry.id))
    return { added: false, full: false }
  }
  if (current.length >= COMPARE_MAX) return { added: false, full: true }
  persist([...current, entry])
  return { added: true, full: false }
}

export function removeFromCompare(id: string) {
  persist(readCompare().filter((e) => e.id !== id))
}

export function clearCompare() {
  persist([])
}

export function subscribeCompare(listener: (entries: CompareEntry[]) => void): () => void {
  const onChange = () => listener(readCompare())
  const onStorage = (e: StorageEvent) => {
    if (e.key === COMPARE_STORAGE_KEY) listener(readCompare())
  }
  window.addEventListener(COMPARE_EVENT, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(COMPARE_EVENT, onChange)
    window.removeEventListener('storage', onStorage)
  }
}
