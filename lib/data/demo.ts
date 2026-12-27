import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { demoDataBlocked } from '@/lib/demo-data'
import { todayInColombo } from '@/lib/format'

/**
 * Public pages hide fictional demo offers in production, and also once genuine
 * verified offers exist, so visitors only ever browse real promotions when we
 * have them. Admin pages keep reading the raw tables.
 */
export const hideDemoData = cache(async (): Promise<boolean> => {
  if (demoDataBlocked()) return true
  const supabase = await createClient()
  const { count } = await supabase
    .from('offers')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'published')
    .eq('is_demo', false)
    .gte('end_date', todayInColombo())
  return (count ?? 0) > 0
})
