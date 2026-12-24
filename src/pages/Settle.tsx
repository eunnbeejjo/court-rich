import { won, fmtDate, hours, totalCost, summarize, type Summary } from '../lib/utils'
import type { Match } from '../lib/types'
import { Stat, Stats } from '../components/Stat'
import { card, cn, empty, pressable, row, sub } from '../lib/ui'
import type { OnOpen } from '../components/MatchCard'

export function Settle({
  matches,
  onOpen,
  account,
  setAccount,
}: {
  matches: Match[]
  onOpen: OnOpen
  account: string
  setAccount: (a: string) => void
}) {
  const rows = matches
    .filter((m) => m.status !== '취소')
    .map((m): [Match, Summary] => [m, summarize(m)])
  const open = rows.filter(([, s]) => s.unpaid > 0)
  const month = new Date().toISOString().slice(0, 7)
  const mine = rows.filter(([m]) => m.date.startsWith(month))
  const sum = (f: (m: Match, s: Summary) => number) => mine.reduce((a, [m, s]) => a + f(m, s), 0)
  return (
    <>
      <label className="mx-2 mb-6">
        입금 계좌 (입금 안내 문구에 들어가요)
        <input
          placeholder="은행 000-0000-0000 예금주"
          value={account}
          onChange={(e) => setAccount(e.target.value)}
        />
      </label>
      <Stats>
        <Stat label="이번 달 테니스" v={`${sum((m) => hours(m.start, m.end))}시간`} tone="sky" />
        <Stat label="대관료·기타" v={won(sum((m) => totalCost(m)))} tone="mint" />
        <Stat label="입금액" v={won(sum((_m, s) => s.paid))} tone="peach" />
        <Stat label="실제 내 부담" v={won(sum((_m, s) => s.hostCost))} tone="pink" />
      </Stats>
      <h3>돌려받을 내 돈</h3>
      {open.length === 0 && <p className={empty}>드디어 코트도 통장도 평화롭네요!</p>}
      {open.map(([m, s]) => (
        <button className={cn(card, 'block', pressable)} key={m.id} onClick={() => onOpen(m.id)}>
          <div className={row}>
            <b>
              {fmtDate(m.date)} {m.court}
            </b>
            <span className="text-red">{won(s.unpaid)}</span>
          </div>
          <div className={sub}>{s.unpaidGuests.map((p) => p.name).join(', ')}</div>
        </button>
      ))}
    </>
  )
}
