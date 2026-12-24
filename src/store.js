import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'

const KEY = 'court-rich:v1'
const empty = { matches: [], guests: [], courts: [], account: '' }
// Supabase 로그인은 이메일 형식이 필요해서, 아이디는 내부용 주소로 바꿔 쓴다.
// '@'가 들어 있으면 실제 이메일로 그대로 쓴다.
const ID_DOMAIN = 'court-rich.app'
export const ID_RE = /^[a-z0-9_.-]{3,20}$/
const toEmail = (id) => (id.includes('@') ? id : `${id}@${ID_DOMAIN}`)
const toName = (email) => email.replace(`@${ID_DOMAIN}`, '')

const readLocal = () => {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY)) } } catch { return empty }
}

// Supabase 설정이 있으면 로그인한 사용자별로 app_state 테이블에 저장,
// 없으면 기존처럼 localStorage에 저장한다.
export function useStore() {
  const cloud = !!supabase
  const [db, setDb] = useState(() => (cloud ? empty : readLocal()))
  const [session, setSession] = useState(null)
  const [status, setStatus] = useState(cloud ? 'loading' : 'ready') // loading | signedOut | ready | error
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const loaded = useRef(false)
  const lastSaved = useRef('')
  const userId = session?.user?.id

  // 로컬 모드 저장
  useEffect(() => {
    if (!cloud) try { localStorage.setItem(KEY, JSON.stringify(db)) } catch {}
  }, [cloud, db])

  // 로그인 상태 구독
  useEffect(() => {
    if (!cloud) return
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      if (!s) { loaded.current = false; lastSaved.current = ''; setDb(empty); setStatus('signedOut') }
    })
    return () => data.subscription.unsubscribe()
  }, [cloud])

  // 로그인한 사용자의 데이터 불러오기 (처음이면 이 브라우저의 로컬 데이터를 올림)
  useEffect(() => {
    if (!cloud || !userId) return
    let alive = true
    loaded.current = false
    setStatus('loading')
    ;(async () => {
      const { data, error } = await supabase.from('app_state').select('data').eq('user_id', userId).maybeSingle()
      if (!alive) return
      if (error) { setError(error.message); setStatus('error'); return }
      const next = data ? { ...empty, ...data.data } : readLocal()
      if (!data) {
        const { error: e } = await supabase.from('app_state').insert({ user_id: userId, data: next })
        if (!alive) return
        if (e) { setError(e.message); setStatus('error'); return }
      }
      lastSaved.current = JSON.stringify(next)
      loaded.current = true
      setDb(next)
      setError('')
      setStatus('ready')
    })()
    return () => { alive = false }
  }, [cloud, userId])

  // 변경 사항 저장 (0.6초 디바운스)
  useEffect(() => {
    if (!cloud || !userId || !loaded.current) return
    const json = JSON.stringify(db)
    if (json === lastSaved.current) { setSaving(false); return }
    setSaving(true)
    const t = setTimeout(async () => {
      const { error } = await supabase.from('app_state')
        .upsert({ user_id: userId, data: db, updated_at: new Date().toISOString() })
      if (error) setError(error.message)
      else { lastSaved.current = json; setError('') }
      setSaving(false)
    }, 600)
    return () => clearTimeout(t)
  }, [cloud, userId, db])

  // 저장 전에 창을 닫으려 하면 경고
  useEffect(() => {
    if (!saving) return
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saving])

  const auth = {
    cloud, status, error, saving,
    name: toName(session?.user?.email || ''),
    signIn: (id, password) => supabase.auth.signInWithPassword({ email: toEmail(id), password }),
    signUp: (id, password) => supabase.auth.signUp({ email: toEmail(id), password }),
    signOut: () => supabase.auth.signOut(),
  }
  return [db, setDb, auth]
}
