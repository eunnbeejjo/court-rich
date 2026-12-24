import { fmtDate, type Summary } from '../lib/utils'
import { card, chip, chipOk, cn, pressable, row, sub } from '../lib/ui'
import type { Match } from '../lib/types'

export type OnOpen = (id: string) => void

// 경기 카드 (홈·일정 목록)
export function Card({ m, s, onOpen }: { m: Match; s: Summary; onOpen: OnOpen }) {
  return (
    <button className={cn(card, 'block', pressable)} onClick={() => onOpen(m.id)}>
      <div className={row}>
        <b>
          {fmtDate(m.date)} {m.start}~{m.end}
        </b>
        <span className="flex flex-wrap gap-8">
          {m.free && <span className={cn(chip, chipOk)}>무료</span>}
          <span className={chip}>{m.type}</span>
        </span>
      </div>
      <div className={sub}>
        {m.court}
        {m.courtNo && ` · ${m.courtNo}번 코트`}
      </div>
      <Slots m={m} seats={s.seats} />
      <div className={cn(row, sub)}>
        <span>
          {s.full ? '코트 만석!' : `${s.seats}/${m.capacity}명 · ${s.needed}자리 비어 있어요`}
        </span>
        <span className={cn(s.unpaidGuests.length > 0 && 'text-red')}>
          미입금 {s.unpaidGuests.length}명
        </span>
      </div>
    </button>
  )
}

// 인원 칸: 모집 인원만큼 칸을 그리고 찬 자리만 칠한다. 내가 같이 치면 첫 칸은 내 자리 색.
export function Slots({ m, seats }: { m: Match; seats: number }) {
  const total = Math.max(m.capacity, seats)
  const look = (i: number) =>
    i >= seats
      ? 'bg-white ring-edge2'
      : i === 0 && m.hostPlays
        ? 'bg-ball-d ring-edge'
        : i >= m.capacity
          ? 'bg-pink ring-red'
          : 'bg-grass ring-edge'
  return (
    <div
      className="mx-2 mt-10 mb-8 flex flex-wrap gap-5"
      role="img"
      aria-label={`${m.capacity}자리 중 ${seats}자리 참`}
    >
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={cn('h-12 w-18 ring-2', look(i))} />
      ))}
    </div>
  )
}
