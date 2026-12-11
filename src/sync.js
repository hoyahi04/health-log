import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_KEY } from './config.js'

export const supabase = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null

// 날짜별로 더 최근에 수정된 기록을 골라 합쳐요
export function mergeData(a, b) {
  const entries = { ...a.entries }
  for (const [d, e] of Object.entries(b.entries || {})) {
    if (!entries[d] || (e?.updatedAt || 0) > (entries[d]?.updatedAt || 0)) entries[d] = e
  }
  const sa = a.settings || {}, sb = b.settings || {}
  const settings = (sb.updatedAt || 0) > (sa.updatedAt || 0) ? sb : sa
  return { version: 1, settings, entries }
}

export async function pullMergePush(userId, local) {
  const { data: row, error } = await supabase.from('health_data').select('data').eq('user_id', userId).maybeSingle()
  if (error) throw error
  const merged = row?.data ? mergeData(local, row.data) : local
  const { error: upErr } = await supabase
    .from('health_data')
    .upsert({ user_id: userId, data: merged, updated_at: new Date().toISOString() })
  if (upErr) throw upErr
  return merged
}
