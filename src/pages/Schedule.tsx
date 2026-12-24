import { useState } from 'react'
import { isUpcoming, summarize, downloadIcs } from '../lib/utils'
import type { Match } from '../lib/types'
import { Card, type OnOpen } from '../components/MatchCard'

export function Schedule({ matches, onOpen }: { matches: Match[]; onOpen: OnOpen }) {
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
