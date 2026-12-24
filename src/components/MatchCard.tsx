import { fmtDate, type Summary } from '../lib/utils'
import type { Match } from '../lib/types'

export type OnOpen = (id: string) => void

// 경기 카드 (홈·일정 목록)
export function Card({ m, s, onOpen }: { m: Match; s: Summary; onOpen: OnOpen }) {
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
export function Slots({ m, seats }: { m: Match; seats: number }) {
  const total = Math.max(m.capacity, seats)
  return (
    <div className="slots" role="img" aria-label={`${m.capacity}자리 중 ${seats}자리 참`}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i >= seats ? '' : i === 0 && m.hostPlays ? 'host' : i >= m.capacity ? 'over' : 'on'} />
      ))}
    </div>
  )
}
