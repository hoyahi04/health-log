import { useRef, useState } from 'react'
import { todayStr, isEntryEmpty } from './storage.js'

export default function Backup({ data, setData }) {
  const fileRef = useRef(null)
  const [msg, setMsg] = useState('')
  const count = Object.values(data.entries).filter((e) => !isEntryEmpty(e)).length

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `health-log-backup-${todayStr()}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMsg(`${count}일치 기록을 내보냈어요.`)
  }

  const importJson = async (ev) => {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (!parsed || typeof parsed.entries !== 'object') throw new Error('형식이 맞지 않아요')
      const incoming = Object.keys(parsed.entries).length
      // 같은 날짜는 가져온 파일 기준으로 덮어써요
      const now = Date.now()
      const stamped = Object.fromEntries(Object.entries(parsed.entries).map(([d, e]) => [d, { ...e, updatedAt: now }]))
      setData({ version: 1, settings: { ...(data.settings || {}), ...(parsed.settings || {}), updatedAt: now }, entries: { ...data.entries, ...stamped } })
      setMsg(`${incoming}일치 기록을 가져왔어요. 같은 날짜는 파일 내용으로 바뀌었어요.`)
    } catch (err) {
      setMsg('가져오기 실패: ' + err.message)
    }
  }

  const wipe = () => {
    if (!count) return
    const typed = prompt(`모든 기록(${count}일치)을 지우려면 "삭제"라고 입력하세요. 먼저 내보내기를 해두세요.`)
    if (typed === '삭제') {
      const now = Date.now()
      setData({ version: 1, settings: { updatedAt: now }, entries: Object.fromEntries(Object.keys(data.entries).map((d) => [d, { updatedAt: now }])) })
      setMsg('모든 기록을 지웠어요.')
    }
  }

  return (
    <div>
      <section className="card">
        <h2>💾 백업</h2>
        <p>
          현재 {count}일치 기록이 있어요. 로그인하지 않았다면 기록은 이 브라우저에만 저장되니, 가끔 내보내기로 백업해 두세요.
        </p>
        <div className="row">
          <button type="button" className="primary" onClick={exportJson}>JSON으로 내보내기</button>
          <button type="button" onClick={() => fileRef.current?.click()}>JSON 가져오기</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importJson} />
        </div>
        {msg && <p className="msg">{msg}</p>}
        <p className="hint">다른 기기로 옮기려면 여기서 내보낸 파일을 그 기기에서 가져오면 돼요. 백업 파일은 GitHub 레포에 올리지 마세요.</p>
      </section>
      <section className="card">
        <h2>⚠️ 전체 삭제</h2>
        <button type="button" className="danger" onClick={wipe} disabled={!count}>모든 기록 지우기</button>
      </section>
    </div>
  )
}
