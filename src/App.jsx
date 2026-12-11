import { useEffect, useState } from 'react'
import DailyLog from './DailyLog.jsx'
import History from './History.jsx'
import Stats from './Stats.jsx'
import Backup from './Backup.jsx'
import QuitCard from './QuitCard.jsx'
import { loadData, saveData, todayStr, isEntryEmpty, readHashImport, mergeIncoming } from './storage.js'

const TABS = [
  ['log', '오늘 기록'],
  ['history', '달력'],
  ['stats', '통계'],
  ['backup', '백업'],
]

export default function App() {
  const [data, setData] = useState(() => {
    const d = loadData()
    const inc = readHashImport()
    if (!inc) return d
    history.replaceState(null, '', location.pathname + location.search)
    const items = Object.keys(inc.entries || {}).sort()
    if (inc.settings?.quitDate) items.push('금연 시작일 ' + inc.settings.quitDate)
    window.__imported = items
    return mergeIncoming(d, inc)
  })
  const [notice, setNotice] = useState(() => (window.__imported ? `링크로 받은 기록을 추가했어요: ${window.__imported.join(', ')}` : ''))
  const [tab, setTab] = useState('log')
  const [date, setDate] = useState(todayStr())

  useEffect(() => saveData(data), [data])

  const setEntry = (entry) => {
    setData((d) => {
      const entries = { ...d.entries }
      if (isEntryEmpty(entry)) delete entries[date]
      else entries[date] = entry
      return { ...d, entries }
    })
  }

  return (
    <div className="app">
      <header>
        <h1>🩺 건강기록</h1>
        <nav>
          {TABS.map(([k, label]) => (
            <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
              {label}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {notice && (
          <div className="notice" onClick={() => setNotice('')}>
            {notice} <span className="hint">(눌러서 닫기)</span>
          </div>
        )}
        {tab === 'log' && (
          <>
            <QuitCard
              quitDate={data.settings?.quitDate || ''}
              entries={data.entries}
              onChange={(quitDate) => setData((d) => ({ ...d, settings: { ...(d.settings || {}), quitDate } }))}
            />
            <DailyLog date={date} setDate={setDate} entry={data.entries[date]} onChange={setEntry} />
          </>
        )}
        {tab === 'history' && (
          <History
            entries={data.entries}
            onOpen={(d) => {
              setDate(d)
              setTab('log')
            }}
          />
        )}
        {tab === 'stats' && <Stats entries={data.entries} />}
        {tab === 'backup' && <Backup data={data} setData={setData} />}
      </main>
      <footer>기록은 이 브라우저에만 저장돼요 · 의료 진단을 대신하지 않아요</footer>
    </div>
  )
}
