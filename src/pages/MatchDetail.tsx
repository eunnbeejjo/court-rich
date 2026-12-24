import { useState, type FormEvent } from 'react'
import type { SetDb } from '../lib/store'
import {
  won,
  fmtDate,
  hours,
  uid,
  totalCost,
  summarize,
  isPaid,
  recruitText,
  unpaidOf,
  groupDunText,
  downloadIcs,
  googleCalUrl,
  defaultCalTitle,
} from '../lib/utils'
import { P_STATUS, newGuest } from '../lib/defaults'
import type { DB, Match, Participant } from '../lib/types'
import { Stat, Stats } from '../components/Stat'
import { acts, btn, card, chip, cn, cta, h2, link, row, sub } from '../lib/ui'
import { kakaoMapUrl, naverMapUrl } from '../lib/maps'

export type Patch = (fn: (m: Match) => Match) => void

// 상세 화면의 설명 줄, 지도 바로가기
const line = cn(sub, 'mx-2 my-4')
const mapLink = 'ml-6 bg-lav px-5 py-1 font-pixel text-11 text-ink no-underline'

// 경기 상세: 비용 요약, 게스트 입금 확인, 경기 관리
export function MatchDetail({
  m,
  db,
  setDb,
  patch,
  back,
  edit,
}: {
  m: Match
  db: DB
  setDb: SetDb
  patch: Patch
  back: () => void
  edit: () => void
}) {
  const s = summarize(m)
  const due = unpaidOf(m) // 아직 입금 확인 안 된 게스트
  const [name, setName] = useState('')
  const [copied, setCopied] = useState('')
  const copy = async (t: string, k: string) => {
    try {
      await navigator.clipboard.writeText(t)
    } catch {
      /* 클립보드 권한 없음 */
    }
    setCopied(k)
    setTimeout(() => setCopied(''), 1500)
  }
  const add = (e: FormEvent) => {
    e.preventDefault()
    const n = name.trim()
    if (!n) return
    let g = db.guests.find((x) => x.name === n)
    if (!g) {
      const ng = newGuest(n)
      g = ng
      setDb((d) => ({ ...d, guests: [...d.guests, ng] }))
    }
    const guestId = g.id
    patch((x) => ({
      ...x,
      participants: [
        ...x.participants,
        { id: uid(), guestId, name: n, fee: x.fee, paid: 0, status: '확정' },
      ],
    }))
    setName('')
  }
  const upd = (pid: string, ch: Partial<Participant>) =>
    patch((x) => ({
      ...x,
      participants: x.participants.map((p) => (p.id === pid ? { ...p, ...ch } : p)),
    }))
  const del = () => {
    if (confirm('이 경기를 삭제할까요?')) {
      setDb((d) => ({ ...d, matches: d.matches.filter((x) => x.id !== m.id) }))
      back()
    }
  }
  return (
    <div>
      <button className={cn(link, 'mx-2 mt-2 mb-6 font-pixel')} onClick={back}>
        ‹ 목록
      </button>
      <h2 className={h2}>
        {fmtDate(m.date)} {m.start}~{m.end}
      </h2>
      <p className={line}>
        {m.court}
        {m.courtNo && ` ${m.courtNo}번 코트`} · {m.type} · {hours(m.start, m.end)}시간
        {m.status === '취소' && ' · 취소됨'}
      </p>
      {m.address && (
        <p className={line}>
          📍 {m.address}
          <a className={mapLink} href={kakaoMapUrl(m.address)} target="_blank" rel="noreferrer">
            카카오맵
          </a>
          <a className={mapLink} href={naverMapUrl(m.address)} target="_blank" rel="noreferrer">
            네이버지도
          </a>
        </p>
      )}
      {/* 일정 메모: 입력한 줄바꿈 그대로 */}
      {m.memo?.trim() && (
        <p className="mx-2 mt-8 mb-4 bg-white px-10 py-8 text-12 whitespace-pre-line shadow-edge-soft">
          <small className="mr-6 font-pixel text-11 text-mute">메모</small>
          {m.memo.trim()}
        </p>
      )}
      <Stats className="my-12">
        <Stat label="총 비용" v={won(totalCost(m))} />
        <Stat label="받을 금액" v={won(s.receivable)} />
        <Stat label="실제 입금" v={won(s.paid)} />
        <Stat
          label="미수금"
          v={won(s.unpaid)}
          warn={s.unpaid > 0}
          note={s.unpaidGuests.map((p) => p.name).join(', ')}
        />
      </Stats>
      {m.hostPlays && <p className={line}>내 몫 {won(s.hostShare)} · 받을 돈에서는 빠져요</p>}
      <p className={line}>{s.full ? '코트 만석!' : `아직 비어 있는 자리 ${s.needed}`}</p>
      <h3>
        게스트{' '}
        {m.participants.length > 0 && (
          <small className="ml-2 font-sans text-11 text-mute">
            {m.participants.length}명 · 미입금 {s.unpaidGuests.length}명
          </small>
        )}
        {due.length > 0 && (
          <button
            className="ml-auto bg-peach px-9 py-4 font-pixel text-11 text-ink shadow-edge active:translate-y-1"
            onClick={() => copy(groupDunText(m, db.account), 'g')}
          >
            {copied === 'g' ? '복사됨' : '입금 안내 복사'}
          </button>
        )}
      </h3>
      {m.participants.length === 0 && (
        <p className={cn(line, 'pt-14 pb-6 text-center leading-[1.6] text-faint')}>
          아직 게스트가 없어요.
          <br />
          아래에 이름을 추가하면 여기서 입금 확인을 할 수 있어요.
        </p>
      )}
      {/* 미납자 먼저 (같은 그룹 안에서는 추가한 순서 유지) */}
      {[...m.participants]
        .sort((a, b) => Number(b.fee > 0 && !isPaid(b)) - Number(a.fee > 0 && !isPaid(a)))
        .map((p) => {
          const paid = isPaid(p)
          return (
            <div className={cn(card, 'flex flex-col gap-7')} key={p.id}>
              <div className={row}>
                <b>{p.name}</b>
                {p.fee === 0 ? (
                  <span className={chip}>참가비 없음</span>
                ) : (
                  <button
                    className={cn(
                      'inline-flex items-center gap-6 py-2 pr-9 pl-5 font-pixel text-13 active:translate-y-1',
                      paid ? 'text-ok' : 'bg-red-bg text-red',
                    )}
                    aria-pressed={paid}
                    onClick={() =>
                      upd(
                        p.id,
                        paid
                          ? { paid: 0, paidAt: undefined }
                          : { paid: p.fee, paidAt: new Date().toISOString() },
                      )
                    }
                  >
                    <i
                      aria-hidden="true"
                      className={cn('block size-22', paid ? 'coin-happy' : 'coin-sad')}
                    />
                    {paid ? '입금완료' : '미입금'}
                  </button>
                )}
              </div>
              <div className={cn(row, sub)}>
                <span>
                  참가비 {won(p.fee)}
                  {p.paid > 0 && !paid && ` · 입금 ${won(p.paid)}`}
                </span>
                <div
                  className="m-2 inline-flex h-22 flex-none bg-white font-pixel text-11 leading-none shadow-edge-soft"
                  role="group"
                  aria-label={`${p.name} 참석 상태`}
                >
                  {P_STATUS.map((x) => (
                    <button
                      key={x}
                      className={cn(
                        'px-8 text-faint active:translate-y-1',
                        p.status === x && 'bg-lav text-ink',
                      )}
                      aria-pressed={p.status === x}
                      onClick={() => upd(p.id, { status: x })}
                    >
                      {x}
                    </button>
                  ))}
                </div>
              </div>
              <div className={acts}>
                <button
                  className={cn(btn, 'text-red')}
                  onClick={() =>
                    patch((x) => ({
                      ...x,
                      participants: x.participants.filter((y) => y.id !== p.id),
                    }))
                  }
                >
                  제거
                </button>
              </div>
            </div>
          )
        })}
      <form className="mx-2 my-10 flex items-center gap-10" onSubmit={add}>
        <input
          className="flex-1"
          list="gl"
          placeholder="게스트 이름 검색 또는 새로 추가"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <datalist id="gl">
          {db.guests.map((g) => (
            <option key={g.id} value={g.name} />
          ))}
        </datalist>
        <button className={cn(cta, 'flex-none px-14 py-8 whitespace-nowrap')} type="submit">
          추가
        </button>
      </form>
      <h3>경기 관리</h3>
      <div className={acts}>
        <button className={btn} onClick={() => copy(recruitText(m, s), 'r')}>
          {copied === 'r' ? '복사됨' : '모집글 복사'}
        </button>
        <button className={btn} onClick={edit}>
          수정
        </button>
        <button
          className={btn}
          onClick={() => patch((x) => ({ ...x, status: x.status === '취소' ? '예정' : '취소' }))}
        >
          {m.status === '취소' ? '취소 해제' : '경기 취소'}
        </button>
        <button className={cn(btn, 'text-red')} onClick={del}>
          삭제
        </button>
      </div>
      <label className="mx-2 mt-14">
        캘린더 저장 이름
        <input
          placeholder={defaultCalTitle(m)}
          value={m.calTitle || ''}
          onChange={(e) => patch((x) => ({ ...x, calTitle: e.target.value }))}
        />
      </label>
      <div className={acts}>
        <button className={btn} onClick={() => downloadIcs([m], `코트부자-${m.date}`)}>
          캘린더에 저장
        </button>
        <a className={btn} href={googleCalUrl(m)} target="_blank" rel="noreferrer">
          구글 캘린더
        </a>
      </div>
    </div>
  )
}
