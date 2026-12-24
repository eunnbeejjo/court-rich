import { useState, type FormEvent } from 'react'
import type { SetDb } from '../lib/store'
import { won, isPaid } from '../lib/utils'
import { newGuest } from '../lib/defaults'
import type { DB, Gender, Guest } from '../lib/types'
import { card, cn, cta, empty, row, sub, two } from '../lib/ui'

export function Guests({ db, setDb }: { db: DB; setDb: SetDb }) {
  const [q, setQ] = useState('')
  const [name, setName] = useState('')
  const stat = (g: Guest) => {
    let played = 0,
      unpaid = 0
    db.matches.forEach((m) =>
      m.participants
        .filter((p) => p.guestId === g.id)
        .forEach((p) => {
          if (p.status === '확정') played++
          if (m.status !== '취소') unpaid += isPaid(p) ? 0 : Math.max(0, p.fee - p.paid)
        }),
    )
    return { played, unpaid }
  }
  const upd = (id: string, ch: Partial<Guest>) =>
    setDb((d) => ({ ...d, guests: d.guests.map((g) => (g.id === id ? { ...g, ...ch } : g)) }))
  const list = db.guests
    .filter((g) => g.name.includes(q))
    .sort((a, b) => Number(b.fav) - Number(a.fav))
  const addGuest = (e: FormEvent) => {
    e.preventDefault()
    const n = name.trim()
    if (n) {
      setDb((d) => ({ ...d, guests: [...d.guests, newGuest(n)] }))
      setName('')
    }
  }
  return (
    <>
      <form className="mx-2 my-10 flex items-center gap-10" onSubmit={addGuest}>
        <input
          className="flex-1"
          placeholder="새 게스트 이름"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className={cn(cta, 'flex-none px-14 py-8 whitespace-nowrap')}>추가</button>
      </form>
      <input
        className="mt-0 mb-12"
        placeholder="게스트 검색"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {list.length === 0 && <p className={empty}>아직 등록된 게스트가 없어요.</p>}
      {list.map((g) => {
        const s = stat(g)
        return (
          <div className={cn(card, 'flex flex-col gap-7')} key={g.id}>
            <div className={row}>
              <b>{g.name}</b>
              <button
                className="px-2 text-16 leading-none text-star"
                aria-label="즐겨찾기"
                onClick={() => upd(g.id, { fav: !g.fav })}
              >
                {g.fav ? '★' : '☆'}
              </button>
            </div>
            <div className={cn(row, sub)}>
              <span>참여 {s.played}회</span>
              <span className={cn(s.unpaid > 0 && 'text-red')}>미입금 {won(s.unpaid)}</span>
            </div>
            <div className={two}>
              <select
                value={g.gender}
                onChange={(e) => upd(g.id, { gender: e.target.value as Gender })}
              >
                <option value="">성별</option>
                <option>남</option>
                <option>여</option>
              </select>
              <input
                placeholder="소속 모임"
                value={g.group}
                onChange={(e) => upd(g.id, { group: e.target.value })}
              />
            </div>
            <input
              placeholder="구력/실력"
              value={g.level}
              onChange={(e) => upd(g.id, { level: e.target.value })}
            />
            <input
              placeholder="메모 (예: 포핸드 좋음, 늦게 옴)"
              value={g.note}
              onChange={(e) => upd(g.id, { note: e.target.value })}
            />
          </div>
        )
      })}
    </>
  )
}
