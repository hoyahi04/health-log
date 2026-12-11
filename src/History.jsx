import { useState } from 'react'
import { scores, isEntryEmpty, normalizeEntry, todayStr } from './storage.js'
import { REGION_BY_ID } from './regions.js'

export const DOMAIN_COLORS = { physical: '#e11d48', mental: '#7c3aed', social: '#0891b2' }
export const DOMAIN_NAMES = { physical: '육체', mental: '정신', social: '사회' }

const WEEK = ['일', '월', '화', '수', '목', '금', '토']

export default function History({ entries, onOpen }) {
  const now = new Date()
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [picked, setPicked] = useState(null)

  const first = new Date(ym.y, ym.m, 1)
  const days = new Date(ym.y, ym.m + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < first.getDay(); i++) cells.push(null)
  for (let d = 1; d <= days; d++) cells.push(todayStr(new Date(ym.y, ym.m, d)))

  const move = (delta) => {
    const d = new Date(ym.y, ym.m + delta, 1)
    setYm({ y: d.getFullYear(), m: d.getMonth() })
    setPicked(null)
  }

  const today = todayStr()
  const pe = picked && entries[picked] ? normalizeEntry(entries[picked]) : null

  return (
    <div>
      <section className="card">
        <div className="cal-head">
          <button type="button" className="ghost" onClick={() => move(-1)}>‹</button>
          <h2>{ym.y}년 {ym.m + 1}월</h2>
          <button type="button" className="ghost" onClick={() => move(1)}>›</button>
        </div>
        <div className="cal">
          {WEEK.map((w) => <div key={w} className="cal-w">{w}</div>)}
          {cells.map((ds, i) => {
            if (!ds) return <div key={'e' + i} />
            const e = entries[ds]
            const has = !isEntryEmpty(e)
            const s = scores(e)
            return (
              <button
                key={ds}
                type="button"
                className={'cal-d' + (has ? ' has' : '') + (ds === today ? ' today' : '') + (ds === picked ? ' picked' : '')}
                onClick={() => setPicked(ds)}
              >
                <span>{Number(ds.slice(8))}</span>
                {has && (
                  <span className="dots">
                    {['physical', 'mental', 'social'].map((k) =>
                      s[k] != null ? (
                        <i key={k} title={`${DOMAIN_NAMES[k]} ${s[k].toFixed(1)}`} style={{ background: DOMAIN_COLORS[k], opacity: 0.25 + (s[k] / 5) * 0.75 }} />
                      ) : null
                    )}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <div className="legend small">
          {Object.keys(DOMAIN_COLORS).map((k) => (
            <span key={k}><i style={{ background: DOMAIN_COLORS[k] }} />{DOMAIN_NAMES[k]}</span>
          ))}
          <span className="hint">진할수록 상태가 좋은 날</span>
        </div>
      </section>

      {picked && (
        <section className="card">
          <div className="cal-head">
            <h2>{picked}</h2>
            <button type="button" className="primary" onClick={() => onOpen(picked)}>
              {pe ? '이 날 기록 수정' : '이 날 기록하기'}
            </button>
          </div>
          {pe ? <Summary e={pe} /> : <p className="muted">기록이 없어요.</p>}
        </section>
      )}
    </div>
  )
}

function Summary({ e }) {
  const pains = Object.entries(e.pains)
  const show = (v, unit = '') => (v === null || v === '' ? '–' : `${v}${unit}`)
  return (
    <div className="summary">
      <div>
        <b>육체</b>
        {pains.length ? (
          <ul>
            {pains.map(([id, p]) => (
              <li key={id}>
                {REGION_BY_ID[id]?.name || id} – 강도 {p.intensity}
                {p.type && `, ${p.type}`}
                {p.memo && ` (${p.memo})`}
              </li>
            ))}
          </ul>
        ) : (
          <span className="muted"> 아픈 곳 없음</span>
        )}
      </div>
      <div>
        <b>정신</b> 기분 {show(e.mental.mood)} · 스트레스 {show(e.mental.stress)} · 불안 {show(e.mental.anxiety)}
        {e.mental.diary && <div className="diary">“{e.mental.diary}”</div>}
      </div>
      <div>
        <b>사회</b> 만난 사람 {show(e.social.people, '명')} · 대화의 질 {show(e.social.quality)} · 외로움 {show(e.social.loneliness)}
        {e.social.note && <div className="diary">{e.social.note}</div>}
      </div>
      <div>
        <b>생활</b> 수면 {show(e.common.sleep, '시간')} · 운동 {show(e.common.exercise, '분')} · 음주 {show(e.common.alcohol, '잔')} · 커피 {show(e.common.coffee, '잔')} · 흡연 {show(e.common.smoke, '개비')} · 흡연 욕구 {show(e.common.craving)}
        {e.common.meds && ` · 약: ${e.common.meds}`}
        {e.common.note && <div className="diary">{e.common.note}</div>}
      </div>
    </div>
  )
}
