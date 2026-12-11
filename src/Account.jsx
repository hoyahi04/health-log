import { useState } from 'react'
import { supabase } from './sync.js'

export default function Account({ session, sync, onSync }) {
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  if (!supabase) {
    return (
      <section className="card">
        <h2>☁️ 계정</h2>
        <p className="muted">서버 동기화가 아직 설정되지 않았어요. 지금은 이 브라우저에만 저장돼요.</p>
      </section>
    )
  }

  const sendLink = async (ev) => {
    ev.preventDefault()
    if (!email) return
    setBusy(true)
    setMsg('')
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: location.origin + location.pathname },
    })
    setBusy(false)
    setMsg(error ? '보내기 실패: ' + error.message : '메일함을 확인하세요. 링크를 누르면 로그인돼요 (스팸함도 확인해 주세요).')
  }

  if (!session) {
    return (
      <section className="card">
        <h2>☁️ 로그인</h2>
        <p>로그인하면 기록이 내 계정에 저장돼서 폰과 PC에서 같이 볼 수 있어요. 지금 이 브라우저에 있는 기록도 로그인하면 계정으로 합쳐져요.</p>
        <form className="row" onSubmit={sendLink}>
          <input className="email" type="email" placeholder="이메일 주소" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <button type="submit" className="primary" disabled={busy}>{busy ? '보내는 중…' : '로그인 링크 받기'}</button>
        </form>
        {msg && <p className="msg">{msg}</p>}
        <p className="hint">비밀번호 없이 메일로 받은 링크로 로그인해요. 처음이면 자동으로 가입돼요.</p>
      </section>
    )
  }

  return (
    <section className="card">
      <h2>☁️ 계정</h2>
      <p>
        <b>{session.user.email}</b> 로 로그인됨 ·{' '}
        {{ syncing: '동기화 중…', ok: '동기화됨', error: '동기화 실패 (인터넷 연결을 확인하세요)', off: '' }[sync]}
      </p>
      <div className="row">
        <button type="button" onClick={onSync}>지금 동기화</button>
        <button type="button" onClick={() => supabase.auth.signOut()}>로그아웃</button>
      </div>
      <p className="hint">로그아웃해도 이 브라우저에 있는 기록은 남아 있어요.</p>
    </section>
  )
}
