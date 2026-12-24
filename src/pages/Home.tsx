import { useState } from 'react'
import { won, summarize, type Summary } from '../lib/utils'
import type { Match } from '../lib/types'
import { Stat, Stats } from '../components/Stat'
import { cn, cta, note } from '../lib/ui'
import { Card, type OnOpen } from '../components/MatchCard'
import mascotRich from '../assets/brand/web/mascot-rich.png'
import mascotPoor from '../assets/brand/web/mascot-poor.png'

const HOME_LIMIT = 5

export function Home({
  matches,
  upcoming,
  onOpen,
  onNew,
  onSettle,
}: {
  matches: Match[]
  upcoming: Match[]
  onOpen: OnOpen
  onNew: () => void
  onSettle: () => void
}) {
  const [all, setAll] = useState(false)
  const sums = upcoming.map((m): [Match, Summary] => [m, summarize(m)])
  const needed = sums.reduce((a, [, s]) => a + s.needed, 0)
  const unpaidPeople = matches.reduce(
    (a, m) => a + (m.status === '취소' ? 0 : summarize(m).unpaidGuests.length),
    0,
  )
  const unpaid = matches.reduce((a, m) => a + (m.status === '취소' ? 0 : summarize(m).unpaid), 0)
  const n = upcoming.length
  const [title, sub] =
    n === 0
      ? ['이런… 코트거지네요!', '코트 재산을 늘려볼까요?']
      : n === 1
        ? ['드디어 첫 코트 재산이 생겼어요!', '']
        : ['오늘도 코트가 넘치네요, 코트부자님!', '']
  return (
    <>
      <section className="relative mx-2 mt-6 mb-16 bg-lav px-16 pt-16 pb-14 shadow-card">
        {/* 마스코트: 예정 코트가 있으면 코트부자, 없으면 코트거지 */}
        <img
          className="absolute right-10 bottom-10 h-auto w-96 object-contain motion-safe:animate-hop"
          src={n === 0 ? mascotPoor : mascotRich}
          alt=""
          aria-hidden="true"
        />
        <h1 className="mr-96 mb-4 font-pixel text-17 leading-[1.45] font-bold">{title}</h1>
        {sub && <p className="mr-96 text-12 text-lav-ink">{sub}</p>}
        <button className={cn(cta, 'mt-12 bg-card px-12 py-7 text-12 text-ink')} onClick={onNew}>
          + 코트 재산 늘리기
        </button>
      </section>
      <Stats>
        <Stat label="내가 가진 코트" v={`${n}`} tone="sky" />
        <Stat label="아직 비어 있는 자리" v={`${needed}`} tone="mint" />
        <Stat
          label="미입금 게스트"
          v={`${unpaidPeople}명`}
          warn={unpaidPeople > 0}
          tone="peach"
          onClick={onSettle}
        />
        <Stat
          label="돌려받을 내 돈"
          v={won(unpaid)}
          warn={unpaid > 0}
          tone="pink"
          onClick={onSettle}
        />
      </Stats>
      {unpaid > 0 && <p className={note}>코트는 부자인데 아직 돈이 안 들어왔어요.</p>}
      {unpaid === 0 && matches.some((m) => summarize(m).settled) && (
        <p className={cn(note, 'text-ok')}>드디어 코트도 통장도 평화롭네요!</p>
      )}
      {sums.length > 0 && <h3>다가오는 코트 {sums.length}개</h3>}
      {(all ? sums : sums.slice(0, HOME_LIMIT)).map(([m, s]) => (
        <Card key={m.id} m={m} s={s} onOpen={onOpen} />
      ))}
      {sums.length > HOME_LIMIT && (
        <button
          className="mx-2 mt-4 mb-12 block w-[calc(100%-4px)] border-2 border-dashed border-edge2 p-8 font-pixel text-12 text-mute"
          onClick={() => setAll((x) => !x)}
          aria-expanded={all}
        >
          {all ? '접기' : `더보기 (${sums.length - HOME_LIMIT}개 더)`}
        </button>
      )}
    </>
  )
}
