import { useState, type FormEvent } from 'react'
import type { SetDb } from '../lib/store'
import {
  won, fmtDate, hours, uid, totalCost, summarize, isPaid, recruitText, unpaidOf, groupDunText,
  downloadIcs, googleCalUrl, defaultCalTitle,
} from '../lib/utils'
import { P_STATUS, newGuest } from '../lib/defaults'
import type { DB, Match, Participant } from '../lib/types'
import { Stat } from '../components/Stat'
import { kakaoMapUrl, naverMapUrl } from '../components/PostcodeModal'

export type Patch = (fn: (m: Match) => Match) => void

// 경기 상세: 비용 요약, 게스트 입금 확인, 경기 관리
export function MatchDetail({ m, db, setDb, patch, back, edit }: {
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
