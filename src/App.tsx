import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useStore, ID_RE, type Auth, type SetDb } from './store'
import {
  won, fmtDate, hours, addHours, uid, isUpcoming, startsAt, totalCost, autoFee,
  summarize, isPaid, recruitText, unpaidOf, groupDunText, downloadIcs, googleCalUrl, defaultCalTitle,
  type Summary,
} from './utils'
import { Px, type PixelName } from './Pixel'
import logoUrl from './assets/brand/web/logo.png'
import mascotRich from './assets/brand/web/mascot-rich.png'
import mascotPoor from './assets/brand/web/mascot-poor.png'
import { PostcodeModal, kakaoMapUrl, naverMapUrl } from './Postcode'
import { CourtManager } from './Courts'
import type {
  Court, DB, Gender, Guest, Indoor, Match, MatchDraft, MatchType, Participant, ParticipantStatus,
} from './types'

type Tab = 'home' | 'schedule' | 'new' | 'guests' | 'settle'
type OnOpen = (id: string) => void
type Patch = (fn: (m: Match) => Match) => void

const TABS: [Tab, string, PixelName][] = [['home', '홈', 'home'], ['schedule', '일정', 'calendar'], ['new', '등록', 'plus'], ['guests', '게스트', 'people'], ['settle', '정산', 'coin']]
const P_STATUS: ParticipantStatus[] = ['대기', '확정']
const DURATIONS = [1, 2, 3, 4]
// 등록 화면 경기 종류 칩: 자주 쓰는 순서, 한 글자 표시 (저장 값은 '혼복' 등 그대로)
const TYPE_CHIPS: [MatchType, string][] = [['혼복', '혼'], ['여복', '여'], ['남복', '남'], ['단식', '단'], ['잡복', '잡']]
const HOME_LIMIT = 5
const newGuest = (name: string): Guest => ({ id: uid(), name, gender: '', level: '', group: '', fav: false, note: '' })
const blank = (): MatchDraft => ({
  date: '', start: '18:00', end: '20:00', court: '', address: '', courtNo: '', indoor: '', type: '혼복',
  capacity: 4, hostPlays: true, free: false, rent: 0, extra: 0, fee: 0, feeAuto: true, memo: '',
})

export default function App() {
  const [db, setDb, auth] = useStore()
  const { view, nav, back } = useHistoryView()
  if (auth.status !== 'ready') return <Gate auth={auth} />

  const { tab, openId, editId } = view
  const editing = (editId && db.matches.find((m) => m.id === editId)) || null
  const matches = [...db.matches].sort((a, b) => startsAt(a).getTime() - startsAt(b).getTime())
  const upcoming = matches.filter(isUpcoming)
  const open = db.matches.find((m) => m.id === openId)
  const patchMatch = (id: string, fn: (m: Match) => Match) =>
    setDb((d) => ({ ...d, matches: d.matches.map((m) => (m.id === id ? fn(m) : m)) }))
  const go = (t: Tab) => nav({ tab: t, openId: null, editId: null })
  const setOpenId = (id: string) => nav({ ...view, openId: id })

  return (
    <div className="app">
      <header className="top"><Brand />
        {auth.cloud && <Account auth={auth} />}
      </header>
      {auth.error && <p className="note">서버에 저장하지 못했어요: {auth.error}</p>}
      <main>
        {open ? (
          <Detail m={open} db={db} setDb={setDb} patch={(fn) => patchMatch(open.id, fn)}
            back={back}
            edit={() => nav({ tab: 'new', openId: null, editId: open.id })} />
        ) : tab === 'home' ? (
          <Home matches={matches} upcoming={upcoming} onOpen={setOpenId} onNew={() => go('new')} onSettle={() => go('settle')} />
        ) : tab === 'schedule' ? (
          <Schedule matches={matches} onOpen={setOpenId} />
        ) : tab === 'new' ? (
          <Form key={editing?.id || 'new'} db={db} setDb={setDb} editing={editing}
            shared={auth.sharedCourts} addShared={auth.addSharedCourt}
            done={(id) => nav({ tab: 'schedule', openId: id, editId: null }, true)} />
        ) : tab === 'guests' ? (
          <Guests db={db} setDb={setDb} />
        ) : (
          <Settle matches={matches} onOpen={setOpenId} account={db.account}
            setAccount={(account) => setDb((d) => ({ ...d, account }))} />
        )}
      </main>
      <ToTop />
      <nav className="tabs">
        {TABS.map(([k, l, icon]) => (
          <button key={k} className={tab === k && !open ? 'on' : ''} onClick={() => go(k)}><Px name={icon} size={18} />{l}</button>
        ))}
      </nav>
    </div>
  )
}

// 헤더 오른쪽 내 계정 버튼: 누르면 아이디 · 자동 저장 상태 · 로그아웃
// 평소엔 아이디만, 저장 중이거나 실패했을 때만 상태를 옆에 띄운다
function Account({ auth }: { auth: Auth }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [open])
  const state = auth.error ? '저장 실패' : auth.saving ? '저장 중…' : ''
  return (
    <div className="account" onClick={(e) => e.stopPropagation()}>
      <button type="button" className={`me ${auth.error ? 'err' : ''}`} aria-expanded={open} onClick={() => setOpen((x) => !x)}>
        <Px name="people" size={9} />{auth.name}{state && <em>{state}</em>}
      </button>
      {open && (
        <div className="menu" role="menu">
          <p><small>로그인 아이디</small><b>{auth.name}</b></p>
          <p className={auth.error ? 'bad' : ''}>
            {auth.error ? '서버에 저장하지 못했어요. 인터넷 연결을 확인해 주세요.'
              : auth.saving ? '저장하는 중이에요…'
              : '바꾼 내용은 자동으로 저장돼요. 다른 기기에서 로그인해도 그대로 보여요.'}
          </p>
          <button type="button" className="link" onClick={auth.signOut}>로그아웃</button>
        </div>
      )}
    </div>
  )
}

// 항상 떠 있는 맨 위로 버튼
const ToTop = () => (
  <button className="totop" aria-label="맨 위로" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
    <Px name="up" size={18} />
  </button>
)

const Brand = () => (
  <span className="brand"><img className="logo" src={logoUrl} alt="코트부자" /><span>코트는 부자, 관리는 스마트하게</span></span>
)

// ── 화면 이동을 브라우저 기록에 남겨서 스와이프·뒤로가기 버튼으로 돌아갈 수 있게 한다 ──
interface View { tab: Tab; openId: string | null; editId: string | null }
interface HistState { view: View; depth: number }
const HOME: View = { tab: 'home', openId: null, editId: null }
const sameView = (a: View, b: View) => a.tab === b.tab && a.openId === b.openId && a.editId === b.editId
const readState = (): HistState | null => {
  const s = history.state as HistState | null
  return s && s.view ? s : null
}

function useHistoryView() {
  const [state, setState] = useState<HistState>(() => readState() || { view: HOME, depth: 0 })
  const cur = useRef(state)
  cur.current = state

  useEffect(() => {
    if (!readState()) history.replaceState(cur.current, '')
    const onPop = () => setState(readState() || { view: HOME, depth: 0 })
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // 홈 화면에 추가해 앱처럼 열면 브라우저 스와이프가 없어서, 왼쪽 끝에서 오른쪽으로 밀면 뒤로 간다.
  useEffect(() => {
    const standalone = matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (!standalone) return
    let sx = 0, sy = 0, tracking = false
    const start = (e: TouchEvent) => {
      const t = e.touches[0]
      tracking = t.clientX < 28 && cur.current.depth > 0
      sx = t.clientX; sy = t.clientY
    }
    const end = (e: TouchEvent) => {
      if (!tracking) return
      tracking = false
      const t = e.changedTouches[0]
      const dx = t.clientX - sx, dy = Math.abs(t.clientY - sy)
      if (dx > 70 && dy < dx * 0.6) history.back()
    }
    window.addEventListener('touchstart', start, { passive: true })
    window.addEventListener('touchend', end, { passive: true })
    return () => { window.removeEventListener('touchstart', start); window.removeEventListener('touchend', end) }
  }, [])

  const nav = (view: View, replace = false) => {
    const prev = cur.current
    if (sameView(prev.view, view)) return
    const next: HistState = { view, depth: replace ? prev.depth : prev.depth + 1 }
    if (replace) history.replaceState(next, ''); else history.pushState(next, '')
    setState(next)
    window.scrollTo(0, 0)
  }
  // 앱 안에서 이동한 기록이 있으면 브라우저 뒤로가기, 없으면(새로고침 직후) 목록으로
  const back = () => {
    const prev = cur.current
    if (prev.depth > 0) history.back()
    else nav({ ...prev.view, openId: null, editId: null }, true)
  }
  return { view: state.view, nav, back }
}

const AUTH_MSG: Record<string, string> = {
  invalid_credentials: '아이디 또는 비밀번호가 맞지 않아요.',
  user_already_exists: '이미 사용 중인 아이디예요.',
  weak_password: '비밀번호를 6자 이상으로 정해 주세요.',
  email_address_invalid: '사용할 수 없는 아이디예요.',
  over_request_rate_limit: '잠시 후 다시 시도해 주세요.',
  email_not_confirmed: 'Supabase에서 이메일 확인(Confirm email)을 꺼 주세요.',
}

function Gate({ auth }: { auth: Auth }) {
  const [signup, setSignup] = useState(false)
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const v = id.trim().toLowerCase()
    if (!v.includes('@') && !ID_RE.test(v)) return setErr('아이디는 영문 소문자·숫자·_ . - 로 3~20자예요.')
    if (signup && pw !== pw2) return setErr('비밀번호가 서로 달라요.')
    setBusy(true); setErr('')
    const { data, error } = signup ? await auth.signUp(v, pw) : await auth.signIn(v, pw)
    setBusy(false)
    if (error) return setErr((error.code && AUTH_MSG[error.code]) || error.message)
    if (signup && !data.session) setErr(AUTH_MSG.email_not_confirmed)
  }
  const toggle = () => { setSignup((s) => !s); setErr(''); setPw(''); setPw2('') }
  return (
    <div className="app">
      <header className="top"><Brand /></header>
      <main>
        {auth.status === 'loading' ? (
          <p className="empty">코트 재산을 불러오는 중…</p>
        ) : auth.status === 'error' ? (
          <>
            <p className="note">데이터를 불러오지 못했어요: {auth.error}</p>
            <div className="acts">
              <button onClick={() => location.reload()}>다시 시도</button>
              <button onClick={auth.signOut}>로그아웃</button>
            </div>
          </>
        ) : (
          <form className="form" onSubmit={submit}>
            <h2>{signup ? '회원가입' : '로그인'}</h2>
            <p className="sub">어느 기기에서든 같은 아이디로 로그인하면 같은 데이터를 볼 수 있어요.</p>
            <label>아이디<input required autoComplete="username" autoCapitalize="none" value={id} onChange={(e) => setId(e.target.value)} /></label>
            <label>비밀번호<input type="password" required minLength={6} autoComplete={signup ? 'new-password' : 'current-password'} value={pw} onChange={(e) => setPw(e.target.value)} /></label>
            {signup && <label>비밀번호 확인<input type="password" required minLength={6} autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></label>}
            {err && <p className="note">{err}</p>}
            <button className="cta" type="submit" disabled={busy}>{busy ? '잠시만요…' : signup ? '가입하고 시작하기' : '로그인'}</button>
            <button type="button" className="link" onClick={toggle}>{signup ? '이미 계정이 있어요 · 로그인' : '처음이에요 · 회원가입'}</button>
          </form>
        )}
      </main>
    </div>
  )
}

function Home({ matches, upcoming, onOpen, onNew, onSettle }: {
  matches: Match[]; upcoming: Match[]; onOpen: OnOpen; onNew: () => void; onSettle: () => void
}) {
  const [all, setAll] = useState(false)
  const sums = upcoming.map((m): [Match, Summary] => [m, summarize(m)])
  const needed = sums.reduce((a, [, s]) => a + s.needed, 0)
  const unpaidPeople = matches.reduce((a, m) => a + (m.status === '취소' ? 0 : summarize(m).unpaidGuests.length), 0)
  const unpaid = matches.reduce((a, m) => a + (m.status === '취소' ? 0 : summarize(m).unpaid), 0)
  const n = upcoming.length
  const [title, sub] =
    n === 0 ? ['이런… 코트거지네요!', '코트 재산을 늘려볼까요?']
    : n === 1 ? ['드디어 첫 코트 재산이 생겼어요!', '']
    : ['오늘도 코트가 넘치네요, 코트부자님!', '']
  return (
    <>
      <section className="hero">
        {/* 마스코트: 예정 코트가 있으면 코트부자, 없으면 코트거지 */}
        <img className="mascot" src={n === 0 ? mascotPoor : mascotRich} alt="" aria-hidden="true" />
        <h1>{title}</h1>{sub && <p>{sub}</p>}
        <button className="cta" onClick={onNew}>+ 코트 재산 늘리기</button>
      </section>
      <div className="stats">
        <Stat label="내가 가진 코트" v={`${n}`} />
        <Stat label="아직 비어 있는 자리" v={`${needed}`} />
        <Stat label="미입금 게스트" v={`${unpaidPeople}명`} warn={unpaidPeople > 0} onClick={onSettle} />
        <Stat label="돌려받을 내 돈" v={won(unpaid)} warn={unpaid > 0} onClick={onSettle} />
      </div>
      {unpaid > 0 && <p className="note">코트는 부자인데 아직 돈이 안 들어왔어요.</p>}
      {unpaid === 0 && matches.some((m) => summarize(m).settled) && <p className="note ok">드디어 코트도 통장도 평화롭네요!</p>}
      {sums.length > 0 && <h3>다가오는 코트 {sums.length}개</h3>}
      {(all ? sums : sums.slice(0, HOME_LIMIT)).map(([m, s]) => <Card key={m.id} m={m} s={s} onOpen={onOpen} />)}
      {sums.length > HOME_LIMIT && (
        <button className="more" onClick={() => setAll((x) => !x)} aria-expanded={all}>
          {all ? '접기' : `더보기 (${sums.length - HOME_LIMIT}개 더)`}
        </button>
      )}
    </>
  )
}

const Stat = ({ label, v, warn, note, onClick }: { label: string; v: string; warn?: boolean; note?: string; onClick?: () => void }) => {
  const body = <><span className={note ? 'split' : undefined}>{label}{note && <small className="who">{note}</small>}</span><em>{v}</em></>
  const cls = `stat ${warn ? 'warn' : ''}`
  return onClick ? <button className={`${cls} go`} onClick={onClick}>{body}</button> : <div className={cls}>{body}</div>
}

function Card({ m, s, onOpen }: { m: Match; s: Summary; onOpen: OnOpen }) {
  return (
    <button className="card" onClick={() => onOpen(m.id)}>
      <div className="row"><b>{fmtDate(m.date)} {m.start}~{m.end}</b><span className="chips">{m.free && <span className="chip ok">무료</span>}<span className="chip">{m.type}</span></span></div>
      <div className="sub">{m.court}{m.courtNo && ` · ${m.courtNo}번 코트`}</div>
      <Slots m={m} seats={s.seats} />
      <div className="row sub">
        <span>{s.full ? '코트 만석!' : `${s.seats}/${m.capacity}명 · ${s.needed}자리 비어 있어요`}</span>
        <span className={s.unpaidGuests.length ? 'bad' : ''}>미입금 {s.unpaidGuests.length}명</span>
      </div>
    </button>
  )
}

// 인원 칸: 모집 인원만큼 칸을 그리고 찬 자리만 칠한다. 내가 같이 치면 첫 칸은 내 자리 색.
function Slots({ m, seats }: { m: Match; seats: number }) {
  const total = Math.max(m.capacity, seats)
  return (
    <div className="slots" role="img" aria-label={`${m.capacity}자리 중 ${seats}자리 참`}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i >= seats ? '' : i === 0 && m.hostPlays ? 'host' : i >= m.capacity ? 'over' : 'on'} />
      ))}
    </div>
  )
}

function Schedule({ matches, onOpen }: { matches: Match[]; onOpen: OnOpen }) {
  const [show, setShow] = useState<'upcoming' | 'past'>('upcoming')
  const list = matches.filter((m) => (show === 'upcoming' ? isUpcoming(m) : !isUpcoming(m)))
  return (
    <>
      <div className="seg">
        <button className={show === 'upcoming' ? 'on' : ''} onClick={() => setShow('upcoming')}>예정</button>
        <button className={show === 'past' ? 'on' : ''} onClick={() => setShow('past')}>지난 경기</button>
      </div>
      {list.length === 0 && <p className="empty">표시할 경기가 없어요.</p>}
      {show === 'upcoming' && list.length > 0 && (
        <div className="acts"><button onClick={() => downloadIcs(list, '코트부자-예정경기')}>예정 경기 {list.length}개 캘린더에 저장</button></div>
      )}
      {list.map((m) => <Card key={m.id} m={m} s={summarize(m)} onOpen={onOpen} />)}
    </>
  )
}

function Form({ db, setDb, editing, done, shared, addShared }: {
  db: DB; setDb: SetDb; editing: Match | null; done: (id: string) => void
  shared: Court[]; addShared: (c: Court) => void
}) {
  // 코트장 목록: 공용 목록 먼저, 그다음 내가 예전에 등록한 것(공용에 없는 것만, 최근 순)
  const key = (c: Court) => c.tag || c.name
  const inShared = (n: string) => shared.find((c) => key(c) === n || c.name === n)
  const allCourts = [...shared, ...[...db.courts].reverse().filter((c) => !inShared(c.name))]
  // 우리 동네가 아닌 공용 코트장은 내 목록에서만 숨길 수 있다 (다른 사람에겐 그대로)
  const hidden = db.hiddenCourts || []
  const isHidden = (c: Court) => !!c.shared && hidden.includes(key(c))
  const order = db.courtOrder || []
  const rank = (c: Court) => { const i = order.indexOf(key(c)); return i < 0 ? order.length + allCourts.indexOf(c) : i }
  const visibleCourts = allCourts.filter((c) => !isHidden(c)).sort((a, b) => rank(a) - rank(b))
  const hiddenCourts = allCourts.filter(isHidden)
  const [managing, setManaging] = useState(false)
  const moveCourt = (i: number, dir: -1 | 1) => {
    const keys = visibleCourts.map(key)
    const j = i + dir
    if (j < 0 || j >= keys.length) return
    ;[keys[i], keys[j]] = [keys[j], keys[i]]
    setDb((d) => ({ ...d, courtOrder: keys }))
  }
  const hideCourt = (c: Court) => setDb((d) => ({ ...d, hiddenCourts: [...(d.hiddenCourts || []).filter((t) => t !== key(c)), key(c)] }))
  const unhideCourt = (c: Court) => setDb((d) => ({ ...d, hiddenCourts: (d.hiddenCourts || []).filter((t) => t !== key(c)) }))
  const findCourt = (n: string) => { const t = n.trim(); return allCourts.find((c) => key(c) === t || c.name === t) }
  const savedAddr = (name: string) => findCourt(name)?.address || ''
  const [f, setF] = useState<MatchDraft>(() => {
    const d = editing || blank()
    return { ...d, address: d.address || savedAddr(d.court) }
  })
  const [searching, setSearching] = useState(false)
  const [addrErr, setAddrErr] = useState('')
  const [rentErr, setRentErr] = useState(false)
  const set = <K extends keyof MatchDraft>(k: K, v: MatchDraft[K]) => setF((x) => ({ ...x, [k]: v }))
  const setCourt = (name: string) => {
    // 저장된 코트장을 고르면 그 코트장 주소로 바꾼다.
    // 새 이름을 입력하면, 직전 코트장에서 따라온 주소는 비우고 직접 검색한 주소는 그대로 둔다.
    const find = findCourt
    setF((x) => {
      const saved = find(name)
      const prev = find(x.court)
      const address = saved ? saved.address : prev && prev.address === x.address ? '' : x.address
      return { ...x, court: name, address }
    })
  }
  // 등록된 코트장: 최근 등록 순, 입력 중이면 띄어쓰기·대소문자 무시하고 걸러서 보여준다.
  const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase()
  const q = norm(f.court)
  const known = !!findCourt(f.court)
  const shownCourts = visibleCourts.filter((c) => known || !q || norm(key(c)).includes(q) || norm(c.name).includes(q))
  const removeCourt = (c: Court) => {
    if (c.shared) return hideCourt(c) // 공용은 내 목록에서만 숨김 (언제든 되돌릴 수 있음)
    if (confirm(`'${c.name}'을(를) 코트장 목록에서 지울까요? (등록된 경기는 그대로예요)`))
      setDb((d) => ({ ...d, courts: d.courts.filter((x) => x.name !== c.name) }))
  }
  const addCourt = (c: Court) => {
    const found = findCourt(c.name)
    if (found && !isHidden(found)) return '이미 목록에 있는 코트장이에요.'
    if (found) { unhideCourt(found); return }
    setDb((d) => ({ ...d, courts: [...d.courts.filter((x) => x.name !== c.name), c], courtOrder: [...visibleCourts.map(key), c.name] }))
    addShared(c) // 다른 호스트도 쓸 수 있게 공용 목록에도 올린다 (로그인 모드)
  }
  const dur = hours(f.start, f.end)
  // 시작 시각을 바꾸면 이용 시간을 유지하도록 종료 시각도 함께 옮긴다.
  const setStart = (start: string) =>
    setF((x) => ({ ...x, start, end: start && x.start ? addHours(start, hours(x.start, x.end)) : x.end }))
  const fee = f.feeAuto ? autoFee(f) : +f.fee
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!f.address) { setAddrErr('코트장 주소를 검색해서 넣어 주세요.'); return }
    if (!f.free && !(+f.rent > 0)) { setRentErr(true); document.querySelector('.rent')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return }
    const rent = f.free ? 0 : +f.rent
    // 정식 이름으로 입력해도 경기에는 짧은 이름(태그)으로 저장한다
    const picked = findCourt(f.court)
    const base = { ...f, court: picked ? key(picked) : f.court.trim(), fee: f.feeAuto ? autoFee({ ...f, rent }) : fee, capacity: +f.capacity, rent, extra: +f.extra }
    const court: Court = { name: base.court, address: f.address }
    const courts = (list: Court[]) => [...list.filter((c) => c.name !== court.name), court]
    if (!inShared(court.name)) addShared(court) // 새 코트장은 공용 목록에도 올린다 (로그인 모드)
    if (editing) {
      // 참가비가 바뀌면 아직 입금 확인 안 된 게스트의 참가비도 새 금액으로 맞춘다
      const m: Match = { ...editing, ...base, participants: editing.participants.map((p) => (isPaid(p) ? p : { ...p, fee: base.fee })) }
      setDb((d) => ({ ...d, courts: courts(d.courts), matches: d.matches.map((x) => (x.id === m.id ? m : x)) }))
      return done(m.id)
    }
    const nm: Match = { ...base, id: uid(), status: '예정', participants: [] }
    setDb((d) => ({ ...d, courts: courts(d.courts), matches: [...d.matches, nm] }))
    done(nm.id)
  }
  return (
    <form className="form" onSubmit={submit}>
      <h2>{editing ? '경기 수정' : '+ 코트 재산 늘리기'}</h2>
      <label>날짜 {f.date && <small>{fmtDate(f.date)}</small>}<input type="date" required value={f.date} onChange={(e) => set('date', e.target.value)} /></label>
      <div className="two">
        <label>시작<input type="time" value={f.start} onChange={(e) => setStart(e.target.value)} /></label>
        <label>종료<input type="time" value={f.end} onChange={(e) => set('end', e.target.value)} /></label>
      </div>
      <div className="seg dur" role="group" aria-label="이용 시간">
        {DURATIONS.map((n) => (
          <button type="button" key={n} className={dur === n ? 'on' : ''} aria-pressed={dur === n}
            onClick={() => set('end', addHours(f.start, n))}>{n}시간</button>
        ))}
      </div>
      <small className="hint">이용 시간 {dur}시간 · 시작 시각을 바꾸면 이용 시간은 그대로 유지돼요</small>
      <label>코트장 이름<input required placeholder="양벌돔" value={f.court} onChange={(e) => setCourt(e.target.value)} /></label>
      {(
        <div className="courts">
          <div className="courts-head">
            <small className="hint">{shownCourts.length ? '등록된 코트장 · 누르면 주소까지 채워져요' : '새 코트장으로 등록돼요'}</small>
            <button type="button" className="link manage" onClick={() => setManaging(true)}>코트장 관리</button>
          </div>
          <div className="chips">
            {shownCourts.map((c) => (
              <span key={key(c)} className={`chipbtn ${key(c) === f.court.trim() ? 'on' : ''} ${c.shared ? 'shared' : ''}`}>
                <button type="button" onClick={() => setCourt(key(c))} title={`${c.name} · ${c.address}`}>{key(c)}</button>
              </span>
            ))}
          </div>
        </div>
      )}
      <label>코트장 주소
        <div className="addr">
          <input readOnly placeholder="주소 검색을 눌러 주세요" value={f.address || ''} onClick={() => setSearching(true)} />
          <button type="button" onClick={() => setSearching(true)}>주소 검색</button>
        </div>
      </label>
      {addrErr && !f.address && <p className="note">{addrErr}</p>}
      {managing && (
        <CourtManager courts={visibleCourts} hidden={hiddenCourts} onMove={moveCourt} onRemove={removeCourt}
          onRestore={unhideCourt} onAdd={addCourt} onClose={() => setManaging(false)} />
      )}
      {searching && (
        <PostcodeModal onClose={() => setSearching(false)} onPick={({ address, buildingName }) => {
          setF((x) => ({ ...x, address, court: x.court.trim() ? x.court : buildingName }))
          setSearching(false)
        }} />
      )}
      <div className="two">
        <label>코트 번호<input placeholder="3, 4" value={f.courtNo} onChange={(e) => set('courtNo', e.target.value)} /></label>
        <label>실내/실외<select value={f.indoor} onChange={(e) => set('indoor', e.target.value as Indoor)}><option value="">선택 안 함</option><option>실내</option><option>실외</option></select></label>
      </div>
      <div className="two typerow">
        <div className="field">
          <span className="flabel">경기 종류</span>
          <div className="seg types" role="radiogroup" aria-label="경기 종류">
            {TYPE_CHIPS.map(([t, short]) => (
              <button type="button" key={t} role="radio" aria-checked={f.type === t} aria-label={t} title={t}
                className={f.type === t ? 'on' : ''} onClick={() => set('type', t)}>{short}</button>
            ))}
          </div>
        </div>
        <div className="field">
          <span className="flabel">모집 인원 <small>나 포함</small></span>
          <div className="stepper">
            <button type="button" aria-label="한 명 줄이기" disabled={+f.capacity <= 1}
              onClick={() => set('capacity', Math.max(1, (+f.capacity || 1) - 1))}>−</button>
            <span className="num" aria-live="polite" aria-label={`모집 인원 ${f.capacity}명`}>{f.capacity}</span>
            <button type="button" aria-label="한 명 늘리기" onClick={() => set('capacity', (+f.capacity || 0) + 1)}>+</button>
          </div>
        </div>
      </div>
      <label className="check"><input type="checkbox" checked={f.hostPlays} onChange={(e) => set('hostPlays', e.target.checked)} />나도 같이 쳐요</label>
      <div className="rent">
        <Money label={<>코트 대관료 {!f.free && <small>필수</small>}</>} value={f.free ? 0 : f.rent} disabled={!!f.free}
          onChange={(v) => { set('rent', v); setRentErr(false) }}
          extra={
            <label className="check free">
              <input type="checkbox" checked={!!f.free}
                onChange={(e) => { const free = e.target.checked; setF((x) => ({ ...x, free, rent: free ? 0 : x.rent })); setRentErr(false) }} />무료
            </label>
          } />
        {rentErr && <p className="note">코트 대관료를 입력해 주세요. 무료라면 오른쪽의 '무료'를 체크해 주세요.</p>}
      </div>
      <Money compact label="기타 비용(공값·조명)" value={f.extra} onChange={(v) => set('extra', v)} />
      <Money label={<>게스트 참가비 {f.feeAuto && <small>자동 계산 · 1인 {won(autoFee(f))}</small>}</>}
        value={f.feeAuto ? autoFee(f) : f.fee} disabled={f.feeAuto} onChange={(v) => set('fee', v)} />
      <label className="check"><input type="checkbox" checked={f.feeAuto} onChange={(e) => set('feeAuto', e.target.checked)} />N빵으로 자동 계산</label>
      <label>메모<textarea rows={2} value={f.memo} onChange={(e) => set('memo', e.target.value)} /></label>
      <button className="cta" type="submit">{editing ? '수정 저장' : '경기 등록'}</button>
    </form>
  )
}

const STEPS: [number, string][] = [[10000, '+1만'], [5000, '+5천'], [1000, '+1천']]

// 금액 입력: 직접 입력도 되고, +1만/+5천/+1천 버튼으로 쌓아 올릴 수도 있다.
// compact: 입력칸과 +1천 버튼을 한 줄에 (공값처럼 천 원 단위로 적은 금액용)
// extra: 버튼 줄 오른쪽 끝에 붙일 것 (대관료의 '무료' 체크)
function Money({ label, value, onChange, disabled, compact, extra }: {
  label: ReactNode; value: number | string; onChange: (v: number | string) => void
  disabled?: boolean; compact?: boolean; extra?: ReactNode
}) {
  const n = +value || 0
  // 숫자 칸 대신 텍스트 칸: 쉼표를 붙여 보여주고, 입력에서는 숫자만 골라낸다.
  const input = (
    <span className="wonin">
      <input type="text" inputMode="numeric" autoComplete="off" disabled={disabled}
        value={value === '' ? '' : n.toLocaleString('ko-KR')}
        onChange={(e) => { const d = e.target.value.replace(/\D/g, ''); onChange(d === '' ? '' : +d) }} />
      <i>원</i>
    </span>
  )
  const reset = <button type="button" className="reset" onClick={() => onChange(0)} disabled={n === 0}>초기화</button>
  if (compact) {
    return (
      <label className="money"><span>{label}</span>
        <div className="chips inline">
          {input}
          <button type="button" onClick={() => onChange(n + 1000)}>+1천</button>
          {reset}
        </div>
      </label>
    )
  }
  return (
    <div className="money">
      <label><span>{label}</span>{input}</label>
      {(!disabled || extra) && (
        <div className="chips">
          {!disabled && STEPS.map(([d, t]) => <button type="button" key={d} onClick={() => onChange(n + d)}>{t}</button>)}
          {!disabled && reset}
          {extra && <span className="chips-end">{extra}</span>}
        </div>
      )}
    </div>
  )
}

function Detail({ m, db, setDb, patch, back, edit }: {
  m: Match; db: DB; setDb: SetDb; patch: Patch; back: () => void; edit: () => void
}) {
  const s = summarize(m)
  const due = unpaidOf(m) // 아직 입금 확인 안 된 게스트
  const [name, setName] = useState('')
  const [copied, setCopied] = useState('')
  const copy = async (t: string, k: string) => {
    try { await navigator.clipboard.writeText(t) } catch { /* 클립보드 권한 없음 */ }
    setCopied(k); setTimeout(() => setCopied(''), 1500)
  }
  const add = (e: FormEvent) => {
    e.preventDefault()
    const n = name.trim(); if (!n) return
    let g = db.guests.find((x) => x.name === n)
    if (!g) { const ng = newGuest(n); g = ng; setDb((d) => ({ ...d, guests: [...d.guests, ng] })) }
    const guestId = g.id
    patch((x) => ({ ...x, participants: [...x.participants, { id: uid(), guestId, name: n, fee: x.fee, paid: 0, status: '확정' }] }))
    setName('')
  }
  const upd = (pid: string, ch: Partial<Participant>) =>
    patch((x) => ({ ...x, participants: x.participants.map((p) => (p.id === pid ? { ...p, ...ch } : p)) }))
  const del = () => { if (confirm('이 경기를 삭제할까요?')) { setDb((d) => ({ ...d, matches: d.matches.filter((x) => x.id !== m.id) })); back() } }
  return (
    <div className="detail">
      <button className="link" onClick={back}>‹ 목록</button>
      <h2>{fmtDate(m.date)} {m.start}~{m.end}</h2>
      <p className="sub">{m.court}{m.courtNo && ` ${m.courtNo}번 코트`} · {m.type} · {hours(m.start, m.end)}시간{m.status === '취소' && ' · 취소됨'}</p>
      {m.address && (
        <p className="sub place">📍 {m.address}
          <a href={kakaoMapUrl(m.address)} target="_blank" rel="noreferrer">카카오맵</a>
          <a href={naverMapUrl(m.address)} target="_blank" rel="noreferrer">네이버지도</a>
        </p>
      )}
      <div className="stats">
        <Stat label="총 비용" v={won(totalCost(m))} />
        <Stat label="받을 금액" v={won(s.receivable)} />
        <Stat label="실제 입금" v={won(s.paid)} />
        <Stat label="미수금" v={won(s.unpaid)} warn={s.unpaid > 0} note={s.unpaidGuests.map((p) => p.name).join(', ')} />
      </div>
      {m.hostPlays && <p className="sub">내 몫 {won(s.hostShare)} · 받을 돈에서는 빠져요</p>}
      <p className="sub">{s.full ? '코트 만석!' : `아직 비어 있는 자리 ${s.needed}`}</p>
      <h3>게스트 {m.participants.length > 0 && <small>{m.participants.length}명 · 미입금 {s.unpaidGuests.length}명</small>}
        {due.length > 0 && <button className="dun" onClick={() => copy(groupDunText(m, db.account), 'g')}>{copied === 'g' ? '복사됨' : '입금 안내 복사'}</button>}
      </h3>
      {m.participants.length === 0 && (
        <p className="empty small">아직 게스트가 없어요.<br />아래에 이름을 추가하면 여기서 입금 확인을 할 수 있어요.</p>
      )}
      {/* 미납자 먼저 (같은 그룹 안에서는 추가한 순서 유지) */}
      {[...m.participants].sort((a, b) => Number(b.fee > 0 && !isPaid(b)) - Number(a.fee > 0 && !isPaid(a))).map((p) => {
        const paid = isPaid(p)
        return (
          <div className="person" key={p.id}>
            <div className="row">
              <b>{p.name}</b>
              {p.fee === 0 ? <span className="chip">참가비 없음</span> : <button className={`coin ${paid ? 'on' : ''}`} aria-pressed={paid}
                onClick={() => upd(p.id, paid ? { paid: 0, paidAt: undefined } : { paid: p.fee, paidAt: new Date().toISOString() })}>
                <i aria-hidden="true" />{paid ? '입금완료' : '미입금'}
              </button>}
            </div>
            <div className="row sub">
              <span>참가비 {won(p.fee)}{p.paid > 0 && !paid && ` · 입금 ${won(p.paid)}`}</span>
              <div className="sw" role="group" aria-label={`${p.name} 참석 상태`}>{P_STATUS.map((x) => (
                <button key={x} className={p.status === x ? 'on' : ''} aria-pressed={p.status === x} onClick={() => upd(p.id, { status: x })}>{x}</button>
              ))}</div>
            </div>
            <div className="acts">
              <button className="danger" onClick={() => patch((x) => ({ ...x, participants: x.participants.filter((y) => y.id !== p.id) }))}>제거</button>
            </div>
          </div>
        )
      })}
      <form className="add" onSubmit={add}>
        <input list="gl" placeholder="게스트 이름 검색 또는 새로 추가" value={name} onChange={(e) => setName(e.target.value)} />
        <datalist id="gl">{db.guests.map((g) => <option key={g.id} value={g.name} />)}</datalist>
        <button className="cta" type="submit">추가</button>
      </form>
      <h3>경기 관리</h3>
      <div className="acts">
        <button onClick={() => copy(recruitText(m, s), 'r')}>{copied === 'r' ? '복사됨' : '모집글 복사'}</button>
        <button onClick={edit}>수정</button>
        <button onClick={() => patch((x) => ({ ...x, status: x.status === '취소' ? '예정' : '취소' }))}>{m.status === '취소' ? '취소 해제' : '경기 취소'}</button>
        <button className="danger" onClick={del}>삭제</button>
      </div>
      <label className="cal">캘린더 저장 이름
        <input placeholder={defaultCalTitle(m)} value={m.calTitle || ''} onChange={(e) => patch((x) => ({ ...x, calTitle: e.target.value }))} />
      </label>
      <div className="acts">
        <button onClick={() => downloadIcs([m], `코트부자-${m.date}`)}>캘린더에 저장</button>
        <a className="btn" href={googleCalUrl(m)} target="_blank" rel="noreferrer">구글 캘린더</a>
      </div>
    </div>
  )
}

function Guests({ db, setDb }: { db: DB; setDb: SetDb }) {
  const [q, setQ] = useState('')
  const [name, setName] = useState('')
  const stat = (g: Guest) => {
    let played = 0, unpaid = 0
    db.matches.forEach((m) => m.participants.filter((p) => p.guestId === g.id).forEach((p) => {
      if (p.status === '확정') played++
      if (m.status !== '취소') unpaid += isPaid(p) ? 0 : Math.max(0, p.fee - p.paid)
    }))
    return { played, unpaid }
  }
  const upd = (id: string, ch: Partial<Guest>) =>
    setDb((d) => ({ ...d, guests: d.guests.map((g) => (g.id === id ? { ...g, ...ch } : g)) }))
  const list = db.guests.filter((g) => g.name.includes(q)).sort((a, b) => Number(b.fav) - Number(a.fav))
  const addGuest = (e: FormEvent) => {
    e.preventDefault()
    const n = name.trim()
    if (n) { setDb((d) => ({ ...d, guests: [...d.guests, newGuest(n)] })); setName('') }
  }
  return (
    <>
      <form className="add" onSubmit={addGuest}>
        <input placeholder="새 게스트 이름" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="cta">추가</button>
      </form>
      <input className="search" placeholder="게스트 검색" value={q} onChange={(e) => setQ(e.target.value)} />
      {list.length === 0 && <p className="empty">아직 등록된 게스트가 없어요.</p>}
      {list.map((g) => {
        const s = stat(g)
        return (
          <div className="person" key={g.id}>
            <div className="row"><b>{g.name}</b>
              <button className="star" aria-label="즐겨찾기" onClick={() => upd(g.id, { fav: !g.fav })}>{g.fav ? '★' : '☆'}</button></div>
            <div className="row sub"><span>참여 {s.played}회</span>
              <span className={s.unpaid ? 'bad' : ''}>미입금 {won(s.unpaid)}</span></div>
            <div className="two">
              <select value={g.gender} onChange={(e) => upd(g.id, { gender: e.target.value as Gender })}><option value="">성별</option><option>남</option><option>여</option></select>
              <input placeholder="소속 모임" value={g.group} onChange={(e) => upd(g.id, { group: e.target.value })} />
            </div>
            <input placeholder="구력/실력" value={g.level} onChange={(e) => upd(g.id, { level: e.target.value })} />
            <input placeholder="메모 (예: 포핸드 좋음, 늦게 옴)" value={g.note} onChange={(e) => upd(g.id, { note: e.target.value })} />
          </div>
        )
      })}
    </>
  )
}

function Settle({ matches, onOpen, account, setAccount }: {
  matches: Match[]; onOpen: OnOpen; account: string; setAccount: (a: string) => void
}) {
  const rows = matches.filter((m) => m.status !== '취소').map((m): [Match, Summary] => [m, summarize(m)])
  const open = rows.filter(([, s]) => s.unpaid > 0)
  const month = new Date().toISOString().slice(0, 7)
  const mine = rows.filter(([m]) => m.date.startsWith(month))
  const sum = (f: (m: Match, s: Summary) => number) => mine.reduce((a, [m, s]) => a + f(m, s), 0)
  return (
    <>
      <label className="acct">입금 계좌 (입금 안내 문구에 들어가요)<input placeholder="은행 000-0000-0000 예금주" value={account} onChange={(e) => setAccount(e.target.value)} /></label>
      <div className="stats">
        <Stat label="이번 달 테니스" v={`${sum((m) => hours(m.start, m.end))}시간`} />
        <Stat label="대관료·기타" v={won(sum((m) => totalCost(m)))} />
        <Stat label="입금액" v={won(sum((_m, s) => s.paid))} />
        <Stat label="실제 내 부담" v={won(sum((_m, s) => s.hostCost))} />
      </div>
      <h3>돌려받을 내 돈</h3>
      {open.length === 0 && <p className="empty">드디어 코트도 통장도 평화롭네요!</p>}
      {open.map(([m, s]) => (
        <button className="card" key={m.id} onClick={() => onOpen(m.id)}>
          <div className="row"><b>{fmtDate(m.date)} {m.court}</b><span className="bad">{won(s.unpaid)}</span></div>
          <div className="sub">{s.unpaidGuests.map((p) => p.name).join(', ')}</div>
        </button>
      ))}
    </>
  )
}
