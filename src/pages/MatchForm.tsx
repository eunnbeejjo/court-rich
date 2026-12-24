import { useState, type FormEvent } from 'react'
import type { SetDb } from '../lib/store'
import { won, fmtDate, hours, addHours, uid, autoFee, isPaid } from '../lib/utils'
import { DURATIONS, TYPE_CHIPS, blank } from '../lib/defaults'
import type { Court, DB, Indoor, Match, MatchDraft } from '../lib/types'
import { Money } from '../components/Money'
import { PostcodeModal } from '../components/PostcodeModal'
import { CourtManager } from '../components/CourtManager'

// 경기 등록·수정
export function MatchForm({ db, setDb, editing, done, shared, addShared }: {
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
