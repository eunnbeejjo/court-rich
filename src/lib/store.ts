import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type {
  AuthError,
  AuthResponse,
  AuthTokenResponsePassword,
  Session,
} from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Court, DB } from './types'

const KEY = 'court-rich:v1'
const empty: DB = { matches: [], guests: [], courts: [], account: '' }
// Supabase 로그인은 이메일 형식이 필요해서, 아이디는 내부용 주소로 바꿔 쓴다.
// '@'가 들어 있으면 실제 이메일로 그대로 쓴다.
const ID_DOMAIN = 'court-rich.app'
export const ID_RE = /^[a-z0-9_.-]{3,20}$/
const toEmail = (id: string) => (id.includes('@') ? id : `${id}@${ID_DOMAIN}`)
const toName = (email: string) => email.replace(`@${ID_DOMAIN}`, '')

// 저장된 데이터를 현재 구조로 맞춘다. (예전 courts는 이름 문자열 배열이었다)
const normalize = (raw: unknown): DB => {
  const d: DB = { ...empty, ...(raw && typeof raw === 'object' ? raw : {}) }
  const courts = (d.courts as unknown[]).map((c) =>
    typeof c === 'string' ? { name: c, address: '' } : (c as Court),
  )
  // 예전 참석 상태 정리: 취소한 게스트는 빼고, 노쇼는 확정으로 (참가비는 그대로 받을 돈)
  const matches = (d.matches || []).map((m) => ({
    ...m,
    participants: m.participants
      .filter((p) => (p.status as string) !== '취소')
      .map((p) => ((p.status as string) === '노쇼' ? { ...p, status: '확정' as const } : p)),
  }))
  return { ...d, courts, matches }
}

const readLocal = (): DB => {
  try {
    return normalize(JSON.parse(localStorage.getItem(KEY) || '{}'))
  } catch {
    return empty
  }
}

const client = () => {
  if (!supabase) throw new Error('Supabase가 설정되지 않았어요.')
  return supabase
}

export type AuthStatus = 'loading' | 'signedOut' | 'ready' | 'error'
export interface Auth {
  sharedCourts: Court[]
  addSharedCourt: (c: Court) => void
  cloud: boolean
  status: AuthStatus
  error: string
  saving: boolean
  name: string
  signIn: (id: string, password: string) => Promise<AuthTokenResponsePassword>
  signUp: (id: string, password: string) => Promise<AuthResponse>
  signOut: () => Promise<{ error: AuthError | null }>
}
export type SetDb = Dispatch<SetStateAction<DB>>

// Supabase 설정이 있으면 로그인한 사용자별로 app_state 테이블에 저장,
// 없으면 기존처럼 localStorage에 저장한다.
export function useStore(): [DB, SetDb, Auth] {
  const cloud = !!supabase
  const [db, setDb] = useState<DB>(() => (cloud ? empty : readLocal()))
  const [session, setSession] = useState<Session | null>(null)
  const [status, setStatus] = useState<AuthStatus>(cloud ? 'loading' : 'ready')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const loaded = useRef(false)
  const lastUser = useRef<string | undefined>(undefined)
  const lastSaved = useRef('')
  const [sharedCourts, setSharedCourts] = useState<Court[]>([])
  const userId = session?.user?.id

  // 로컬 모드 저장
  useEffect(() => {
    if (!cloud)
      try {
        localStorage.setItem(KEY, JSON.stringify(db))
      } catch {
        /* 저장 공간 부족 등 */
      }
  }, [cloud, db])

  // 로그인 상태 구독
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      const uid = s?.user?.id
      if (uid && uid !== lastUser.current) {
        loaded.current = false
        setStatus('loading')
      }
      lastUser.current = uid
      if (!s) {
        loaded.current = false
        lastSaved.current = ''
        setDb(empty)
        setSharedCourts([])
        setStatus('signedOut')
      }
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // 로그인한 사용자의 데이터 불러오기 (처음이면 이 브라우저의 로컬 데이터를 올림)
  useEffect(() => {
    const sb = supabase
    if (!sb || !userId) return
    let alive = true
    loaded.current = false
    void (async () => {
      const { data, error } = await sb
        .from('app_state')
        .select('data')
        .eq('user_id', userId)
        .maybeSingle()
      if (!alive) return
      if (error) {
        setError(error.message)
        setStatus('error')
        return
      }
      const next: DB = data ? normalize(data.data) : readLocal()
      if (!data) {
        const { error: e } = await sb.from('app_state').insert({ user_id: userId, data: next })
        if (!alive) return
        if (e) {
          setError(e.message)
          setStatus('error')
          return
        }
      }
      lastSaved.current = JSON.stringify(next)
      loaded.current = true
      setDb(next)
      setError('')
      setStatus('ready')
    })()
    return () => {
      alive = false
    }
  }, [userId])

  // 공용 코트장 목록 (테이블이 아직 없으면 조용히 건너뛴다)
  useEffect(() => {
    const sb = supabase
    if (!sb || !userId) return
    let alive = true
    sb.from('courts')
      .select('name, tag, address')
      .order('created_at')
      .then(({ data, error }) => {
        if (alive && !error && data) setSharedCourts(data.map((c) => ({ ...c, shared: true })))
      })
    return () => {
      alive = false
    }
  }, [userId])

  // 변경 사항 저장 (0.6초 디바운스)
  useEffect(() => {
    const sb = supabase
    if (!sb || !userId || !loaded.current) return
    const json = JSON.stringify(db)
    if (json === lastSaved.current) {
      setSaving(false)
      return
    }
    setSaving(true)
    const t = setTimeout(async () => {
      const { error } = await sb
        .from('app_state')
        .upsert({ user_id: userId, data: db, updated_at: new Date().toISOString() })
      if (error) setError(error.message)
      else {
        lastSaved.current = json
        setError('')
      }
      setSaving(false)
    }, 600)
    return () => clearTimeout(t)
  }, [userId, db])

  // 저장 전에 창을 닫으려 하면 경고
  useEffect(() => {
    if (!saving) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saving])

  const auth: Auth = {
    cloud,
    status,
    error,
    saving,
    sharedCourts,
    addSharedCourt: (c) => {
      const sb = supabase
      if (!sb || !userId) return
      const row = { name: c.name, tag: c.tag || c.name, address: c.address }
      sb.from('courts')
        .insert(row)
        .then(({ error }) => {
          if (!error) setSharedCourts((list) => [...list, { ...row, shared: true }])
        })
    },
    name: toName(session?.user?.email || ''),
    signIn: (id, password) => client().auth.signInWithPassword({ email: toEmail(id), password }),
    signUp: (id, password) => client().auth.signUp({ email: toEmail(id), password }),
    signOut: () => client().auth.signOut(),
  }
  return [db, setDb, auth]
}
