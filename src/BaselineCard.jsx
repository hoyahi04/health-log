import { useEffect, useState } from 'react'

// 평소(만성) 건강 상태 메모. 날짜와 상관없이 늘 보여요.
export default function BaselineCard({ value, onChange }) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])

  if (editing) {
    return (
      <section className="card">
        <h2>📌 평소 건강 상태</h2>
        <textarea rows="4" placeholder="한 줄에 하나씩. 예: 눈이 늘 피로함" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="row" style={{ marginTop: 8 }}>
          <button type="button" className="primary" onClick={() => { onChange(text.trim()); setEditing(false) }}>저장</button>
          <button type="button" onClick={() => { setText(value); setEditing(false) }}>취소</button>
        </div>
      </section>
    )
  }
  const lines = (value || '').split('\n').map((s) => s.trim()).filter(Boolean)
  return (
    <section className="card">
      <div className="cal-head">
        <h2>📌 평소 건강 상태</h2>
        <button type="button" className="ghost small" onClick={() => setEditing(true)}>{lines.length ? '수정' : '추가'}</button>
      </div>
      {lines.length ? (
        <ul className="baseline">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
      ) : (
        <p className="muted">원래 약한 곳, 앓고 있는 병, 알레르기 같은 걸 적어두세요.</p>
      )}
    </section>
  )
}
