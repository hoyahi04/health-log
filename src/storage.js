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
    common: { sleep: null, exercise: null, alcohol: null, meds: '' },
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
