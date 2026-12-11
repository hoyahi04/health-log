import { useState } from 'react'
import BodyMap from './BodyMap.jsx'
import { REGIONS, REGION_BY_ID, VIEWS } from './regions.js'
import { scores, normalizeEntry, todayStr } from './storage.js'
import { DOMAIN_COLORS, DOMAIN_NAMES } from './History.jsx'

// 0 → 회색, 1 → 진한 빨강 (빈도 히트맵)
function heat(t) {
  if (!t) return '#e9edf1'
  const stops = [[254, 226, 226], [248, 113, 113], [185, 28, 28], [99, 14, 14]]
  const x = Math.min(1, t) * (stops.length - 1)
  const i = Math.min(stops.length - 2, Math.floor(x))
  const f = x - i
  const c = stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * f))
  return `rgb(${c.join(',')})`
}

export default function Stats({ entries }) {
  const now = new Date()
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [range, setRange] = useState(30)

  const prefix = `${ym.y}-${String(ym.m + 1).padStart(2, '0')}`
  const monthEntries = Object.entries(entries).filter(([d]) => d.startsWith(prefix))
  const counts = {}
  const sums = {}
  for (const [, e] of monthEntries) {
    for (const [id, p] of Object.entries(normalizeEntry(e).pains)) {
      counts[id] = (counts[id] || 0) + 1
      sums[id] = (sums[id] || 0) + (p.intensity || 0)
    }
  }
  const max = Math.max(0, ...Object.values(counts))
  const fills = Object.fromEntries(REGIONS.map((r) => [r.id, counts[r.id] ? heat(counts[r.id] / Math.max(max, 1)) : undefined]))
  const titles = Object.fromEntries(
    Object.keys(counts).map((id) => [id, `${REGION_BY_ID[id]?.name}: ${counts[id]}일, 평균 강도 ${(sums[id] / counts[id]).toFixed(1)}`])
  )
  const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 8)

  const move = (delta) => {
    const d = new Date(ym.y, ym.m + delta, 1)
    setYm({ y: d.getFullYear(), m: d.getMonth() })
  }

  // 추이 데이터
  const series = []
  for (let i = range - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const ds = todayStr(d)
    const c = normalizeEntry(entries[ds]).common
    series.push({ date: ds, ...scores(entries[ds]), sleep: c.sleep, craving: c.craving, smoke: c.smoke })
  }

  return (
    <div>
      <section className="card">
        <div className="cal-head">
          <button type="button" className="ghost" onClick={() => move(-1)}>‹</button>
          <h2>{ym.y}년 {ym.m + 1}월 · 자주 아픈 곳</h2>
          <button type="button" className="ghost" onClick={() => move(1)}>›</button>
        </div>
        <div className="heat-wrap">
          <div className="heat-maps">
            {VIEWS.map((v) => (
              <div key={v.id} className="heat-map">
                <BodyMap view={v.id} fills={fills} titles={titles} showLabel={false} />
                <span>{v.label}</span>
              </div>
            ))}
          </div>
          <div className="heat-side">
            <div className="sub">많이 아팠던 부위</div>
            {top.length ? (
              <ol>
                {top.map((id) => (
                  <li key={id}>
                    <i style={{ background: heat(counts[id] / max) }} />
                    {REGION_BY_ID[id]?.name} · {counts[id]}일 · 평균 {(sums[id] / counts[id]).toFixed(1)}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted">이 달에는 통증 기록이 없어요.</p>
            )}
            <p className="hint">색이 진할수록 그 부위가 아팠던 날이 많아요.</p>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="cal-head">
          <h2>영역별 점수 추이</h2>
          <div className="seg">
            {[14, 30, 90].map((n) => (
              <button key={n} type="button" className={range === n ? 'on' : ''} onClick={() => setRange(n)}>{n}일</button>
            ))}
          </div>
        </div>
        <LineChart data={series} keys={['physical', 'mental', 'social']} colors={DOMAIN_COLORS} names={DOMAIN_NAMES} yMin={1} yMax={5} />
        <p className="hint">1~5점, 높을수록 좋아요. 육체는 가장 심한 통증 강도로, 정신은 기분·스트레스·불안으로, 사회는 대화의 질·외로움으로 계산해요.</p>
      </section>

      <section className="card">
        <h2>🚭 흡연 욕구와 흡연량</h2>
        <LineChart data={series} keys={['craving', 'smoke']} colors={{ craving: '#d97706', smoke: '#475569' }} names={{ craving: '흡연 욕구(1~5)', smoke: '흡연(개비)' }} yMin={0} yMax={Math.max(5, ...series.map((s) => s.smoke || 0))} />
        <p className="hint">금연 초기 2~4주 동안 욕구가 높다가 점점 줄어드는 게 보통이에요.</p>
      </section>

      <section className="card">
        <h2>수면 시간</h2>
        <LineChart data={series} keys={['sleep']} colors={{ sleep: '#2563eb' }} names={{ sleep: '수면(시간)' }} yMin={0} yMax={Math.max(10, ...series.map((s) => s.sleep || 0))} />
      </section>
    </div>
  )
}

function LineChart({ data, keys, colors, names, yMin, yMax }) {
  const W = 640, H = 220, P = { l: 32, r: 12, t: 12, b: 28 }
  const x = (i) => P.l + (i * (W - P.l - P.r)) / Math.max(1, data.length - 1)
  const y = (v) => P.t + (1 - (v - yMin) / (yMax - yMin)) * (H - P.t - P.b)
  const ticks = []
  const step = yMax - yMin > 6 ? 2 : 1
  for (let v = yMin; v <= yMax; v += step) ticks.push(v)
  const labelEvery = Math.ceil(data.length / 7)
  const hasAny = data.some((d) => keys.some((k) => d[k] != null))

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={P.l - 6} y={y(t) + 4} textAnchor="end" className="axis">{t}</text>
          </g>
        ))}
        {data.map((d, i) =>
          i % labelEvery === 0 ? (
            <text key={d.date} x={x(i)} y={H - 8} textAnchor="middle" className="axis">{d.date.slice(5).replace('-', '/')}</text>
          ) : null
        )}
        {keys.map((k) => {
          // 빈 날은 선을 끊어요
          const segs = []
          let cur = []
          data.forEach((d, i) => {
            if (d[k] == null) { if (cur.length) segs.push(cur); cur = [] }
            else cur.push([x(i), y(d[k])])
          })
          if (cur.length) segs.push(cur)
          return (
            <g key={k}>
              {segs.map((s, j) => (
                <polyline key={j} points={s.map((p) => p.join(',')).join(' ')} fill="none" stroke={colors[k]} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
              ))}
              {data.map((d, i) =>
                d[k] != null ? (
                  <circle key={i} cx={x(i)} cy={y(d[k])} r="3" fill={colors[k]}>
                    <title>{`${d.date} ${names[k]} ${Number(d[k]).toFixed(1)}`}</title>
                  </circle>
                ) : null
              )}
            </g>
          )
        })}
        {!hasAny && <text x={W / 2} y={H / 2} textAnchor="middle" className="axis">아직 기록이 없어요</text>}
      </svg>
      {keys.length > 1 && (
        <div className="legend small">
          {keys.map((k) => <span key={k}><i style={{ background: colors[k] }} />{names[k]}</span>)}
        </div>
      )}
    </div>
  )
}
