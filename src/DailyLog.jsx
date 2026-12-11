import { useState } from 'react'
import BodyMap from './BodyMap.jsx'
import Body3D from './Body3D.jsx'
import { REGION_BY_ID, PAIN_TYPES, INTENSITY_COLORS, INTENSITY_LABELS, VIEWS } from './regions.js'
import { normalizeEntry } from './storage.js'

const LOG_VIEWS = [
  { id: '3d', label: '3D 전신' },
  { id: 'face', label: '얼굴 상세' },
  { id: 'mouth', label: '치아' },
  { id: 'organs', label: '장기' },
]

function Scale({ label, value, onChange, low, high }) {
  return (
    <div className="scale">
      <div className="scale-head">
        <span>{label}</span>
        <span className="hint">{low} ← → {high}</span>
      </div>
      <div className="scale-btns">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className={'chip' + (value === n ? ' on' : '')}
            onClick={() => onChange(value === n ? null : n)}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  )
}

function NumberField({ label, unit, value, onChange, step = 1 }) {
  return (
    <label className="field">
      <span>{label}</span>
      <span className="num">
        <input
          type="number"
          min="0"
          step={step}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        />
        <em>{unit}</em>
      </span>
    </label>
  )
}

export default function DailyLog({ date, setDate, entry, onChange }) {
  const e = normalizeEntry(entry)
  const [view, setView] = useState('3d')
  const [selected, setSelected] = useState(null)

  const update = (section, patch) => onChange({ ...e, [section]: { ...e[section], ...patch } })

  const setPain = (id, patch) => {
    const pains = { ...e.pains }
    if (patch === null) delete pains[id]
    else pains[id] = { intensity: 2, type: '', memo: '', ...(pains[id] || {}), ...patch }
    onChange({ ...e, pains })
  }

  const fills = Object.fromEntries(Object.entries(e.pains).map(([id, p]) => [id, INTENSITY_COLORS[p.intensity || 1]]))
  const sel = selected ? e.pains[selected] : null
  const painList = Object.entries(e.pains)

  return (
    <div className="daily">
      <div className="date-row">
        <button type="button" className="ghost" onClick={() => setDate(shift(date, -1))}>‹</button>
        <input type="date" value={date} onChange={(ev) => ev.target.value && setDate(ev.target.value)} />
        <button type="button" className="ghost" onClick={() => setDate(shift(date, 1))}>›</button>
        <span className="saved">자동 저장돼요</span>
      </div>

      <section className="card">
        <h2>🫀 육체적 건강</h2>
        <p className="muted">아프거나 불편한 곳을 눌러서 강도와 느낌을 남기세요. 3D 모델은 돌려볼 수 있고, 이·잇몸·목구멍 같은 안쪽 부위와 장기는 위쪽 탭에서 고를 수 있어요.</p>
        <div className="body-wrap">
          <div className="body-col">
            <div className="seg">
              {LOG_VIEWS.map((v) => (
                <button key={v.id} type="button" className={view === v.id ? 'on' : ''} onClick={() => setView(v.id)}>
                  {v.label}
                </button>
              ))}
            </div>
            {view === '3d' ? (
              <Body3D fills={fills} selected={selected} onSelect={(id) => setSelected(id)} />
            ) : (
              <BodyMap view={view} fills={fills} selected={selected} onSelect={(id) => setSelected(id)} />
            )}
            <button
              type="button"
              className={'chip whole' + (selected === 'general_whole' ? ' on' : '')}
              style={e.pains.general_whole ? { background: INTENSITY_COLORS[e.pains.general_whole.intensity], borderColor: INTENSITY_COLORS[e.pains.general_whole.intensity] } : undefined}
              onClick={() => setSelected('general_whole')}
            >
              전신 (몸살·열·피로)
            </button>
            <div className="legend">
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n}><i style={{ background: INTENSITY_COLORS[n] }} />{n}</span>
              ))}
            </div>
          </div>

          <div className="pain-panel">
            {selected ? (
              <div className="pain-editor">
                <h3>{REGION_BY_ID[selected].name}</h3>
                {!sel ? (
                  <button type="button" className="primary" onClick={() => setPain(selected, {})}>
                    여기가 불편해요
                  </button>
                ) : (
                  <>
                    <div className="sub">강도</div>
                    <div className="scale-btns">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={'chip' + (sel.intensity === n ? ' on' : '')}
                          style={sel.intensity === n ? { background: INTENSITY_COLORS[n], borderColor: INTENSITY_COLORS[n], color: n >= 4 ? '#fff' : '#222' } : undefined}
                          onClick={() => setPain(selected, { intensity: n })}
                        >
                          {n}
                        </button>
                      ))}
                      <span className="hint">{INTENSITY_LABELS[sel.intensity]}</span>
                    </div>
                    <div className="sub">느낌</div>
                    <div className="chips">
                      {PAIN_TYPES.map((t) => (
                        <button
                          key={t}
                          type="button"
                          className={'chip' + (sel.type === t ? ' on' : '')}
                          onClick={() => setPain(selected, { type: sel.type === t ? '' : t })}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                    <div className="sub">메모</div>
                    <textarea
                      rows="2"
                      placeholder="예: 아침에 일어날 때 더 심함"
                      value={sel.memo}
                      onChange={(ev) => setPain(selected, { memo: ev.target.value })}
                    />
                    <button type="button" className="danger" onClick={() => setPain(selected, null)}>
                      이 부위 기록 지우기
                    </button>
                  </>
                )}
              </div>
            ) : (
              <p className="muted">인체 모델에서 부위를 선택하세요.</p>
            )}

            {painList.length > 0 && (
              <div className="pain-list">
                <div className="sub">오늘 기록한 부위</div>
                <ul>
                  {painList.map(([id, p]) => (
                    <li key={id}>
                      <button
                        type="button"
                        className="linkish"
                        onClick={() => {
                          const rv = REGION_BY_ID[id]?.view
                          if (rv === 'organs' || rv === 'mouth' || (rv === 'face' && view === 'face')) setView(rv)
                          else if (rv === 'front' || rv === 'back' || rv === 'face') setView('3d')
                          setSelected(id)
                        }}
                      >
                        <i style={{ background: INTENSITY_COLORS[p.intensity] }} />
                        {REGION_BY_ID[id]?.name || id} · {p.intensity}
                        {p.type && ` · ${p.type}`}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="card">
        <h2>🧠 정신적 건강</h2>
        <Scale label="기분" low="나쁨" high="좋음" value={e.mental.mood} onChange={(v) => update('mental', { mood: v })} />
        <Scale label="스트레스" low="낮음" high="높음" value={e.mental.stress} onChange={(v) => update('mental', { stress: v })} />
        <Scale label="불안" low="낮음" high="높음" value={e.mental.anxiety} onChange={(v) => update('mental', { anxiety: v })} />
        <label className="field col">
          <span>한 줄 일기</span>
          <input type="text" placeholder="오늘 하루를 한 줄로" value={e.mental.diary} onChange={(ev) => update('mental', { diary: ev.target.value })} />
        </label>
      </section>

      <section className="card">
        <h2>🤝 사회적 건강</h2>
        <NumberField label="오늘 만난/대화한 사람" unit="명" value={e.social.people} onChange={(v) => update('social', { people: v })} />
        <Scale label="대화의 질" low="별로" high="좋음" value={e.social.quality} onChange={(v) => update('social', { quality: v })} />
        <Scale label="외로움" low="낮음" high="높음" value={e.social.loneliness} onChange={(v) => update('social', { loneliness: v })} />
        <label className="field col">
          <span>메모</span>
          <input type="text" placeholder="누구와 무엇을 했는지" value={e.social.note} onChange={(ev) => update('social', { note: ev.target.value })} />
        </label>
      </section>

      <section className="card">
        <h2>📋 생활 습관</h2>
        <div className="grid2">
          <NumberField label="수면" unit="시간" step={0.5} value={e.common.sleep} onChange={(v) => update('common', { sleep: v })} />
          <NumberField label="운동" unit="분" step={5} value={e.common.exercise} onChange={(v) => update('common', { exercise: v })} />
          <NumberField label="음주" unit="잔" value={e.common.alcohol} onChange={(v) => update('common', { alcohol: v })} />
          <NumberField label="커피" unit="잔" value={e.common.coffee} onChange={(v) => update('common', { coffee: v })} />
          <NumberField label="흡연" unit="개비" value={e.common.smoke} onChange={(v) => update('common', { smoke: v })} />
        </div>
        <Scale label="흡연 욕구" low="거의 없음" high="참기 힘듦" value={e.common.craving} onChange={(v) => update('common', { craving: v })} />
        <label className="field col">
          <span>복용 약</span>
          <input type="text" placeholder="예: 타이레놀 500mg 1정" value={e.common.meds} onChange={(ev) => update('common', { meds: ev.target.value })} />
        </label>
        <label className="field col">
          <span>몸 상태 메모</span>
          <textarea rows="2" placeholder="예: 퇴근 후 피로감이 줄었음" value={e.common.note} onChange={(ev) => update('common', { note: ev.target.value })} />
        </label>
      </section>
    </div>
  )
}

function shift(date, days) {
  const d = new Date(date + 'T00:00:00')
  d.setDate(d.getDate() + days)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
