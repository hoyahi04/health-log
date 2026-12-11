// 모든 기록은 이 브라우저의 localStorage 에만 저장돼요. 서버로 전송되지 않아요.
const KEY = 'health-log-v1'

export function todayStr(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function emptyEntry() {
  return {
    pains: {}, // regionId -> { intensity 1-5, type, memo }
    mental: { mood: null, stress: null, anxiety: null, diary: '' },
    social: { people: null, quality: null, loneliness: null, note: '' },
    common: { sleep: null, exercise: null, alcohol: null, coffee: null, smoke: null, craving: null, meds: '', note: '' },
  }
}

export function loadData() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { version: 1, entries: {} }
    const parsed = JSON.parse(raw)
    if (!parsed.entries) return { version: 1, entries: {} }
    return parsed
  } catch {
    return { version: 1, entries: {} }
  }
}

export function saveData(data) {
  localStorage.setItem(KEY, JSON.stringify(data))
}

// 링크(#add=...)로 받은 기록을 기존 기록에 합쳐요. 링크의 # 뒷부분은 서버로 전송되지 않아요.
export function mergeIncoming(data, incoming) {
  const entries = { ...data.entries }
  for (const [date, inc] of Object.entries(incoming.entries || {})) {
    const cur = normalizeEntry(entries[date])
    const n = normalizeEntry(inc)
    const pick = (a, b) => Object.fromEntries(Object.keys(a).map((k) => [k, b[k] !== null && b[k] !== '' && b[k] !== undefined ? b[k] : a[k]]))
    entries[date] = {
      updatedAt: Date.now(),
      pains: { ...cur.pains, ...n.pains },
      mental: pick(cur.mental, n.mental),
      social: pick(cur.social, n.social),
      common: pick(cur.common, n.common),
    }
  }
  const settings = incoming.settings ? { ...(data.settings || {}), ...incoming.settings, updatedAt: Date.now() } : data.settings || {}
  return { ...data, settings, entries }
}

export function readHashImport() {
  const m = location.hash.match(/^#add=([A-Za-z0-9_-]+=*)$/)
  if (!m) return null
  try {
    const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}

// 금연 며칠째인지 (시작일 = 1일째)
export function quitDays(quitDate, today = todayStr()) {
  if (!quitDate) return null
  const a = new Date(quitDate + 'T00:00:00'), b = new Date(today + 'T00:00:00')
  return Math.round((b - a) / 86400000) + 1
}

export function normalizeEntry(e) {
  const base = emptyEntry()
  return {
    pains: { ...(e?.pains || {}) },
    mental: { ...base.mental, ...(e?.mental || {}) },
    social: { ...base.social, ...(e?.social || {}) },
    common: { ...base.common, ...(e?.common || {}) },
  }
}

export function isEntryEmpty(e) {
  if (!e) return true
  const n = normalizeEntry(e)
  const anyVal = (o) => Object.values(o).some((v) => v !== null && v !== '')
  return Object.keys(n.pains).length === 0 && !anyVal(n.mental) && !anyVal(n.social) && !anyVal(n.common)
}

// 세 영역 점수 (1~5, 높을수록 좋음). 기록이 없으면 null.
const avg = (arr) => {
  const v = arr.filter((x) => typeof x === 'number')
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

export function scores(e) {
  if (!e) return { physical: null, mental: null, social: null }
  const n = normalizeEntry(e)
  const pains = Object.values(n.pains).map((p) => p.intensity || 0)
  const hasAny = !isEntryEmpty(e)
  const physical = hasAny ? (pains.length ? Math.max(1, 5 - Math.max(...pains) * 0.8) : 5) : null
  const inv = (x) => (typeof x === 'number' ? 6 - x : null)
  const mental = avg([n.mental.mood, inv(n.mental.stress), inv(n.mental.anxiety)])
  const social = avg([n.social.quality, inv(n.social.loneliness)])
  return { physical, mental, social }
}
