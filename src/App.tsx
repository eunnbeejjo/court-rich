import { useState, type FormEvent } from 'react'
import { useStore, ID_RE, type Auth, type SetDb } from './store'
import {
  won, fmtDate, hours, TYPES, uid, isUpcoming, startsAt, totalCost, autoFee,
  summarize, payState, recruitText, dunText, downloadIcs, googleCalUrl, defaultCalTitle,
  type Summary,
} from './utils'
import { PostcodeModal, kakaoMapUrl, naverMapUrl } from './Postcode'
import type {
  Court, DB, Gender, Guest, Indoor, Match, MatchDraft, MatchType, Participant, ParticipantStatus,
} from './types'

type Tab = 'home' | 'schedule' | 'new' | 'guests' | 'settle'
type OnOpen = (id: string) => void
type Patch = (fn: (m: Match) => Match) => void

const TABS: [Tab, string][] = [['home', '홈'], ['schedule', '일정'], ['new', '등록'], ['guests', '게스트'], ['settle', '정산']]
const P_STATUS: ParticipantStatus[] = ['대기', '확정', '취소', '노쇼']
const newGuest = (name: string): Guest => ({ id: uid(), name, gender: '', level: '', group: '', fav: false, note: '' })
const blank = (): MatchDraft => ({
  date: '', start: '18:00', end: '20:00', court: '', address: '', courtNo: '', indoor: '', type: '혼복',
  capacity: 4, hostPlays: true, rent: 0, extra: 0, fee: 0, feeAuto: true, source: '', memo: '',
})

export default function App() {
  const [db, setDb, auth] = useStore()
  const [tab, setTab] = useState<Tab>('home')
  const [openId, setOpenId] = useState<string | null>(null)
  const [editing, setEditing] = useState<Match | null>(null)
  if (auth.status !== 'ready') return <Gate auth={auth} />

  const matches = [...db.matches].sort((a, b) => startsAt(a).getTime() - startsAt(b).getTime())
  const upcoming = matches.filter(isUpcoming)
  const open = db.matches.find((m) => m.id === openId)
  const patchMatch = (id: string, fn: (m: Match) => Match) =>
    setDb((d) => ({ ...d, matches: d.matches.map((m) => (m.id === id ? fn(m) : m)) }))
  const go = (t: Tab) => { setTab(t); setOpenId(null); if (t !== 'new') setEditing(null) }

  return (
    <div className="app">
      <header className="top"><b>코트부자</b><span>코트는 부자, 관리는 스마트하게.</span>
        {auth.cloud && (
          <span className="sync">
            {auth.name} · {auth.error ? <em className="bad">저장 실패</em> : auth.saving ? '저장 중…' : '저장됨'}
            <button className="link" onClick={auth.signOut}>로그아웃</button>
          </span>
        )}
      </header>
      {auth.error && <p className="note">서버에 저장하지 못했어요: {auth.error}</p>}
      <main>
        {open ? (
          <Detail m={open} db={db} setDb={setDb} patch={(fn) => patchMatch(open.id, fn)}
            back={() => setOpenId(null)}
            edit={() => { setEditing(open); setOpenId(null); setTab('new') }} />
        ) : tab === 'home' ? (
          <Home matches={matches} upcoming={upcoming} onOpen={setOpenId} onNew={() => go('new')} />
        ) : tab === 'schedule' ? (
          <Schedule matches={matches} onOpen={setOpenId} />
        ) : tab === 'new' ? (
          <Form key={editing?.id || 'new'} db={db} setDb={setDb} editing={editing}
            done={(id) => { setEditing(null); setTab('schedule'); setOpenId(id) }} />
        ) : tab === 'guests' ? (
          <Guests db={db} setDb={setDb} />
        ) : (
          <Settle matches={matches} onOpen={setOpenId} account={db.account}
            setAccount={(account) => setDb((d) => ({ ...d, account }))} />
        )}
      </main>
      <nav className="tabs">
        {TABS.map(([k, l]) => (
          <button key={k} className={tab === k && !open ? 'on' : ''} onClick={() => go(k)}>{l}</button>
        ))}
      </nav>
    </div>
  )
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
      <header className="top"><b>코트부자</b><span>코트는 부자, 관리는 스마트하게.</span></header>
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

function Home({ matches, upcoming, onOpen, onNew }: {
  matches: Match[]; upcoming: Match[]; onOpen: OnOpen; onNew: () => void
}) {
  const sums = upcoming.map((m): [Match, Summary] => [m, summarize(m)])
  const needed = sums.reduce((a, [, s]) => a + s.needed, 0)
  const unpaidPeople = matches.reduce((a, m) => a + (m.status === '취소' ? 0 : summarize(m).unpaidGuests.length), 0)
  const unpaid = matches.reduce((a, m) => a + (m.status === '취소' ? 0 : summarize(m).unpaid), 0)
  const n = upcoming.length
  const [title, sub] =
    n === 0 ? ['이런… 지금은 코트거지네요!', '가진 코트가 하나도 없어요. 코트 재산을 늘려볼까요?']
    : n === 1 ? ['드디어 첫 코트 재산이 생겼어요!', '']
    : ['오늘도 코트가 넘치네요, 코트부자님!', '']
  return (
    <>
      <section className="hero">
        <h1>{title}</h1>{sub && <p>{sub}</p>}
        <button className="cta" onClick={onNew}>+ 코트 재산 늘리기</button>
      </section>
      <div className="stats">
        <Stat label="내가 가진 코트" v={`${n}`} />
        <Stat label="아직 비어 있는 자리" v={`${needed}`} />
        <Stat label="미입금 게스트" v={`${unpaidPeople}명`} warn={unpaidPeople > 0} />
        <Stat label="돌려받을 내 돈" v={won(unpaid)} warn={unpaid > 0} />
      </div>
      {unpaid > 0 && <p className="note">코트는 부자인데 아직 돈이 안 들어왔어요.</p>}
      {unpaid === 0 && matches.some((m) => summarize(m).settled) && <p className="note ok">드디어 코트도 통장도 평화롭네요!</p>}
      {sums.slice(0, 5).map(([m, s]) => <Card key={m.id} m={m} s={s} onOpen={onOpen} />)}
    </>
  )
}

const Stat = ({ label, v, warn }: { label: string; v: string; warn?: boolean }) =>
  <div className={`stat ${warn ? 'warn' : ''}`}><em>{v}</em><span>{label}</span></div>

function Card({ m, s, onOpen }: { m: Match; s: Summary; onOpen: OnOpen }) {
  const pct = Math.min(100, Math.round((s.seats / m.capacity) * 100))
  return (
    <button className="card" onClick={() => onOpen(m.id)}>
      <div className="row"><b>{fmtDate(m.date)} {m.start}~{m.end}</b><span className="chip">{m.type}</span></div>
      <div className="sub">{m.court}{m.courtNo && ` · ${m.courtNo}번 코트`}</div>
      <div className="bar"><i style={{ width: `${pct}%` }} /></div>
      <div className="row sub">
        <span>{s.full ? '코트 만석!' : `${s.seats}/${m.capacity}명 · ${s.needed}자리 비어 있어요`}</span>
        <span className={s.unpaidGuests.length ? 'bad' : ''}>미입금 {s.unpaidGuests.length}명</span>
      </div>
    </button>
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

function Form({ db, setDb, editing, done }: {
  db: DB; setDb: SetDb; editing: Match | null; done: (id: string) => void
}) {
  const savedAddr = (name: string) => db.courts.find((c) => c.name === name.trim())?.address || ''
  const [f, setF] = useState<MatchDraft>(() => {
    const d = editing || blank()
    return { ...d, address: d.address || savedAddr(d.court) }
  })
  const [searching, setSearching] = useState(false)
  const [addrErr, setAddrErr] = useState('')
  const set = <K extends keyof MatchDraft>(k: K, v: MatchDraft[K]) => setF((x) => ({ ...x, [k]: v }))
  const setCourt = (name: string) => {
    const a = savedAddr(name) // 저장된 코트장을 고르면 주소 자동 입력
    setF((x) => ({ ...x, court: name, ...(a ? { address: a } : {}) }))
  }
  const fee = f.feeAuto ? autoFee(f) : +f.fee
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!f.address) { setAddrErr('코트장 주소를 검색해서 넣어 주세요.'); return }
    const base = { ...f, court: f.court.trim(), fee, capacity: +f.capacity, rent: +f.rent, extra: +f.extra }
    const court: Court = { name: base.court, address: f.address }
    const courts = (list: Court[]) => [...list.filter((c) => c.name !== court.name), court]
    if (editing) {
      const m: Match = { ...editing, ...base }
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
        <label>시작<input type="time" value={f.start} onChange={(e) => set('start', e.target.value)} /></label>
        <label>종료<input type="time" value={f.end} onChange={(e) => set('end', e.target.value)} /></label>
      </div>
      <small className="hint">이용 시간 {hours(f.start, f.end)}시간</small>
      <label>코트장 이름<input list="courts" required placeholder="양벌돔" value={f.court} onChange={(e) => setCourt(e.target.value)} /></label>
      <datalist id="courts">{db.courts.map((c) => <option key={c.name} value={c.name}>{c.address}</option>)}</datalist>
      <label>코트장 주소
        <div className="addr">
          <input readOnly placeholder="주소 검색을 눌러 주세요" value={f.address || ''} onClick={() => setSearching(true)} />
          <button type="button" onClick={() => setSearching(true)}>주소 검색</button>
        </div>
      </label>
      {addrErr && !f.address && <p className="note">{addrErr}</p>}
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
      <div className="two">
        <label>경기 종류<select value={f.type} onChange={(e) => set('type', e.target.value as MatchType)}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>모집 인원(호스트 포함)<input type="number" min="1" value={f.capacity} onChange={(e) => set('capacity', e.target.value)} /></label>
      </div>
      <label className="check"><input type="checkbox" checked={f.hostPlays} onChange={(e) => set('hostPlays', e.target.checked)} />호스트도 경기에 참여해요</label>
      <div className="two">
        <label>코트 대관료<input type="number" min="0" value={f.rent} onChange={(e) => set('rent', e.target.value)} /></label>
        <label>기타 비용(공값·조명)<input type="number" min="0" value={f.extra} onChange={(e) => set('extra', e.target.value)} /></label>
      </div>
      <label>게스트 참가비 {f.feeAuto && <small>자동 계산</small>}
        <input type="number" disabled={f.feeAuto} value={f.feeAuto ? autoFee(f) : f.fee} onChange={(e) => set('fee', e.target.value)} /></label>
      <label className="check"><input type="checkbox" checked={f.feeAuto} onChange={(e) => set('feeAuto', e.target.checked)} />N빵으로 자동 계산</label>
      <label>모집 경로<input placeholder="카톡, 밴드, 지인" value={f.source} onChange={(e) => set('source', e.target.value)} /></label>
      <label>메모<textarea rows={2} value={f.memo} onChange={(e) => set('memo', e.target.value)} /></label>
      <button className="cta" type="submit">{editing ? '수정 저장' : '경기 등록'}</button>
    </form>
  )
}

function Detail({ m, db, setDb, patch, back, edit }: {
  m: Match; db: DB; setDb: SetDb; patch: Patch; back: () => void; edit: () => void
}) {
  const s = summarize(m)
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
        <Stat label="미수금" v={won(s.unpaid)} warn={s.unpaid > 0} />
      </div>
      {m.hostPlays && <p className="sub">호스트 본인 부담 {won(s.hostShare)} (미수금에 포함 안 됨)</p>}
      <p className="sub">{s.full ? '코트 만석!' : `아직 비어 있는 자리 ${s.needed}`}</p>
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
      <h3>게스트</h3>
      {m.participants.map((p) => (
        <div className="person" key={p.id}>
          <div className="row"><b>{p.name}</b><span className={`chip ${payState(p) === '입금 완료' ? 'ok' : 'bad'}`}>{payState(p)}</span></div>
          <div className="row sub">
            <span>{won(p.fee)} · 입금 {won(p.paid)}</span>
            <select value={p.status} onChange={(e) => upd(p.id, { status: e.target.value as ParticipantStatus })}>{P_STATUS.map((x) => <option key={x}>{x}</option>)}</select>
          </div>
          <div className="acts">
            <button onClick={() => upd(p.id, { paid: p.paid >= p.fee ? 0 : p.fee })}>{p.paid >= p.fee ? '입금 취소' : '입금 확인'}</button>
            {p.paid < p.fee && <button onClick={() => copy(dunText(m, p, db.account), p.id)}>{copied === p.id ? '복사됨' : '입금 안내'}</button>}
            <button className="danger" onClick={() => patch((x) => ({ ...x, participants: x.participants.filter((y) => y.id !== p.id) }))}>제거</button>
          </div>
        </div>
      ))}
      <form className="add" onSubmit={add}>
        <input list="gl" placeholder="게스트 이름 검색 또는 새로 추가" value={name} onChange={(e) => setName(e.target.value)} />
        <datalist id="gl">{db.guests.map((g) => <option key={g.id} value={g.name} />)}</datalist>
        <button className="cta" type="submit">추가</button>
      </form>
    </div>
  )
}

function Guests({ db, setDb }: { db: DB; setDb: SetDb }) {
  const [q, setQ] = useState('')
  const [name, setName] = useState('')
  const stat = (g: Guest) => {
    let played = 0, unpaid = 0, cancel = 0, noshow = 0
    db.matches.forEach((m) => m.participants.filter((p) => p.guestId === g.id).forEach((p) => {
      if (p.status === '확정') played++
      if (p.status === '취소') cancel++
      if (p.status === '노쇼') noshow++
      if (p.status !== '취소' && m.status !== '취소') unpaid += Math.max(0, p.fee - p.paid)
    }))
    return { played, unpaid, cancel, noshow }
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
            <div className="row sub"><span>참여 {s.played}회 · 취소 {s.cancel} · 노쇼 {s.noshow}</span>
              <span className={s.unpaid ? 'bad' : ''}>미입금 {won(s.unpaid)}</span></div>
            <div className="two">
              <select value={g.gender} onChange={(e) => upd(g.id, { gender: e.target.value as Gender })}><option value="">성별</option><option>남</option><option>여</option></select>
              <input placeholder="소속 모임" value={g.group} onChange={(e) => upd(g.id, { group: e.target.value })} />
            </div>
            <input placeholder="구력/실력" value={g.level} onChange={(e) => upd(g.id, { level: e.target.value })} />
            <input placeholder="개인 메모 (호스트만 보여요)" value={g.note} onChange={(e) => upd(g.id, { note: e.target.value })} />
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
