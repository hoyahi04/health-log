import { useState } from 'react'
import { quitDays, normalizeEntry } from './storage.js'

// 금연 시간에 따른 일반적인 몸의 변화 (일 단위)
const MILESTONES = [
  [1, '하루: 혈중 일산화탄소가 정상 수준으로 내려가요'],
  [3, '3일: 니코틴이 몸에서 거의 빠져나가요. 금단 증상이 가장 심한 시기예요'],
  [14, '2주: 혈액순환과 폐 기능이 좋아지기 시작해요'],
  [30, '1개월: 기침과 숨참이 줄어들어요'],
  [90, '3개월: 폐 기능이 눈에 띄게 회복돼요'],
  [365, '1년: 심장질환 위험이 흡연자의 절반 정도로 줄어요'],
]

export default function QuitCard({ quitDate, entries, onChange }) {
  const [editing, setEditing] = useState(false)
  const days = quitDays(quitDate)

  if (!quitDate || editing) {
    return (
      <section className="card quit">
        <h2>🚭 금연</h2>
        <label className="field">
          <span>금연 시작일</span>
          <input
            type="date"
            value={quitDate}
            onChange={(e) => { onChange(e.target.value); if (e.target.value) setEditing(false) }}
          />
        </label>
        {quitDate && <button type="button" className="danger" onClick={() => { onChange(''); setEditing(false) }}>금연 기록 끄기</button>}
      </section>
    )
  }

  // 시작일 이후 흡연한 날
  const slips = Object.entries(entries).filter(([d, e]) => d >= quitDate && (normalizeEntry(e).common.smoke || 0) > 0)
  const next = MILESTONES.find(([d]) => d > days)
  const reached = [...MILESTONES].reverse().find(([d]) => d <= days)

  return (
    <section className="card quit">
      <div className="cal-head">
        <h2>🚭 금연 <b className="quit-days">{days > 0 ? `${days}일째` : '시작 전'}</b></h2>
        <button type="button" className="ghost small" onClick={() => setEditing(true)}>수정</button>
      </div>
      <div className="muted">
        {quitDate} 시작
        {slips.length > 0 && ` · 시작 후 흡연한 날 ${slips.length}일`}
      </div>
      {reached && <div className="quit-ms">✓ {reached[1]}</div>}
      {next && <div className="hint">다음: {next[1]} ({next[0] - days}일 남음)</div>}
    </section>
  )
}
