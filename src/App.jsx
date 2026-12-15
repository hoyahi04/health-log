import { useEffect, useRef, useState } from 'react'
import Account from './Account.jsx'
import { supabase, pullMergePush } from './sync.js'
import DailyLog from './DailyLog.jsx'
import History from './History.jsx'
import Stats from './Stats.jsx'
import Backup from './Backup.jsx'
import QuitCard from './QuitCard.jsx'
import BaselineCard from './BaselineCard.jsx'
import { loadData, saveData, todayStr, isEntryEmpty, readHashImport, mergeIncoming } from './storage.js'

const TABS = [
  ['log', '오늘 기록'],
  ['history', '달력'],
  ['stats', '통계'],
  ['backup', '계정·백업'],
]

export default function App() {
  const [data, setData] = useState(() => {
    const d = loadData()
    const inc = readHashImport()
    if (!inc) return d
    history.replaceState(null, '', location.pathname + location.search)
    const items = Object.keys(inc.entries || {}).sort()
    if (inc.settings?.quitDate) items.push('금연 시작일 ' + inc.settings.quitDate)
    if (inc.settings?.baseline) items.push('평소 건강 상태')
    window.__imported = items
    return mergeIncoming(d, inc)
  })
  const [notice, setNotice] = useState(() => (window.__imported ? `링크로 받은 기록을 추가했어요: ${window.__imported.join(', ')}` : ''))
  const [tab, setTab] = useState('log')
  const [date, setDate] = useState(todayStr())

  useEffect(() => saveData(data), [data])

  // ---- 로그인 & 동기화 ----
  const [session, setSession] = useState(null)
  const [sync, setSync] = useState(supabase ? 'off' : 'disabled') // off | syncing | ok | error
  const dataRef = useRef(data)
  dataRef.current = data
  const lastSynced = useRef('')
  const syncing = useRef(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const runSync = async () => {
    if (!session || syncing.current) return
    syncing.current = true
    setSync('syncing')
    try {
      const merged = await pullMergePush(session.user.id, dataRef.current)
      lastSynced.current = JSON.stringify(merged)
      if (JSON.stringify(dataRef.current) !== lastSynced.current) setData(merged)
      setSync('ok')
    } catch (err) {
      console.error(err)
      setSync('error')
    } finally {
      syncing.current = false
    }
  }

  useEffect(() => {
    if (!session) { setSync(supabase ? 'off' : 'disabled'); return }
    runSync()
    const onFocus = () => runSync()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [session?.user?.id])

  useEffect(() => {
    if (!session || JSON.stringify(data) === lastSynced.current) return
    const t = setTimeout(runSync, 1500)
    return () => clearTimeout(t)
  }, [data, session?.user?.id])

  const setEntry = (entry) => {
    setData((d) => ({ ...d, entries: { ...d.entries, [date]: { ...entry, updatedAt: Date.now() } } }))
  }

  return (
    <div className="app">
      <header>
        <h1>
          🩺 건강기록
          {sync !== 'disabled' && (
            <button type="button" className={'sync-badge s-' + sync} onClick={() => setTab('backup')}>
              {{ off: '로그인 안 됨', syncing: '동기화 중…', ok: '☁️ 동기화됨', error: '⚠️ 동기화 실패' }[sync]}
            </button>
          )}
        </h1>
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
              onChange={(quitDate) => setData((d) => ({ ...d, settings: { ...(d.settings || {}), quitDate, updatedAt: Date.now() } }))}
            />
            <BaselineCard
              value={data.settings?.baseline || ''}
              onChange={(baseline) => setData((d) => ({ ...d, settings: { ...(d.settings || {}), baseline, updatedAt: Date.now() } }))}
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
        {tab === 'backup' && (
          <>
            <Account session={session} sync={sync} onSync={runSync} />
            <Backup data={data} setData={setData} />
          </>
        )}
      </main>
      <footer>{session ? '기록은 내 계정에만 저장돼요' : '기록은 이 브라우저에만 저장돼요'} · 의료 진단을 대신하지 않아요</footer>
    </div>
  )
}
