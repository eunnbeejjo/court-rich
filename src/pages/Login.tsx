import { useState, type FormEvent } from 'react'
import { ID_RE, type Auth } from '../lib/store'
import { Brand } from '../components/Brand'
import { Frame, Main, TopBar } from '../components/Layout'
import { acts, btn, cn, cta, empty, h2, link, note, sub } from '../lib/ui'

// 로그인·회원가입 (불러오는 중/불러오기 실패 화면도 여기서)
const AUTH_MSG: Record<string, string> = {
  invalid_credentials: '아이디 또는 비밀번호가 맞지 않아요.',
  user_already_exists: '이미 사용 중인 아이디예요.',
  weak_password: '비밀번호를 6자 이상으로 정해 주세요.',
  email_address_invalid: '사용할 수 없는 아이디예요.',
  over_request_rate_limit: '잠시 후 다시 시도해 주세요.',
  email_not_confirmed: 'Supabase에서 이메일 확인(Confirm email)을 꺼 주세요.',
}

export function Login({ auth }: { auth: Auth }) {
  const [signup, setSignup] = useState(false)
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const v = id.trim().toLowerCase()
    if (!v.includes('@') && !ID_RE.test(v))
      return setErr('아이디는 영문 소문자·숫자·_ . - 로 3~20자예요.')
    if (signup && pw !== pw2) return setErr('비밀번호가 서로 달라요.')
    setBusy(true)
    setErr('')
    const { data, error } = signup ? await auth.signUp(v, pw) : await auth.signIn(v, pw)
    setBusy(false)
    if (error) return setErr((error.code && AUTH_MSG[error.code]) || error.message)
    if (signup && !data.session) setErr(AUTH_MSG.email_not_confirmed)
  }
  const toggle = () => {
    setSignup((s) => !s)
    setErr('')
    setPw('')
    setPw2('')
  }
  return (
    <Frame>
      <TopBar>
        <Brand />
      </TopBar>
      <Main>
        {auth.status === 'loading' ? (
          <p className={empty}>코트 재산을 불러오는 중…</p>
        ) : auth.status === 'error' ? (
          <>
            <p className={note}>데이터를 불러오지 못했어요: {auth.error}</p>
            <div className={acts}>
              <button className={btn} onClick={() => location.reload()}>
                다시 시도
              </button>
              <button className={btn} onClick={auth.signOut}>
                로그아웃
              </button>
            </div>
          </>
        ) : (
          <form className="flex flex-col gap-12 px-2" onSubmit={submit}>
            <h2 className={h2}>{signup ? '회원가입' : '로그인'}</h2>
            <p className={cn(sub, 'my-12')}>
              어느 기기에서든 같은 아이디로 로그인하면 같은 데이터를 볼 수 있어요.
            </p>
            <label>
              아이디
              <input
                required
                autoComplete="username"
                autoCapitalize="none"
                value={id}
                onChange={(e) => setId(e.target.value)}
              />
            </label>
            <label>
              비밀번호
              <input
                type="password"
                required
                minLength={6}
                autoComplete={signup ? 'new-password' : 'current-password'}
                value={pw}
                onChange={(e) => setPw(e.target.value)}
              />
            </label>
            {signup && (
              <label>
                비밀번호 확인
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={pw2}
                  onChange={(e) => setPw2(e.target.value)}
                />
              </label>
            )}
            {err && <p className={note}>{err}</p>}
            <button className={cta} type="submit" disabled={busy}>
              {busy ? '잠시만요…' : signup ? '가입하고 시작하기' : '로그인'}
            </button>
            <button type="button" className={link} onClick={toggle}>
              {signup ? '이미 계정이 있어요 · 로그인' : '처음이에요 · 회원가입'}
            </button>
          </form>
        )}
      </Main>
    </Frame>
  )
}
