import { useStore } from './lib/store'
import { isUpcoming, startsAt } from './lib/utils'
import { cn, note } from './lib/ui'
import type { Match } from './lib/types'
import { useHistoryView, type Tab } from './hooks/useHistoryView'
import { Px, type PixelName } from './components/Pixel'
import { Brand } from './components/Brand'
import { Account } from './components/Account'
import { ToTop } from './components/ToTop'
import { Frame, Main, TopBar } from './components/Layout'
import { Login } from './pages/Login'
import { Home } from './pages/Home'
import { Schedule } from './pages/Schedule'
import { MatchForm } from './pages/MatchForm'
import { MatchDetail } from './pages/MatchDetail'
import { Guests } from './pages/Guests'
import { Settle } from './pages/Settle'

const TABS: [Tab, string, PixelName][] = [
  ['home', '홈', 'home'],
  ['schedule', '일정', 'calendar'],
  ['new', '등록', 'plus'],
  ['guests', '게스트', 'people'],
  ['settle', '정산', 'coin'],
]

// 앱 뼈대: 로그인 확인 → 헤더 · 현재 화면 · 하단 탭
export default function App() {
  const [db, setDb, auth] = useStore()
  const { view, nav, back } = useHistoryView()
  if (auth.status !== 'ready') return <Login auth={auth} />

  const { tab, openId, editId } = view
  const editing = (editId && db.matches.find((m) => m.id === editId)) || null
  const matches = [...db.matches].sort((a, b) => startsAt(a).getTime() - startsAt(b).getTime())
  const upcoming = matches.filter(isUpcoming)
  const open = db.matches.find((m) => m.id === openId)
  const patchMatch = (id: string, fn: (m: Match) => Match) =>
    setDb((d) => ({ ...d, matches: d.matches.map((m) => (m.id === id ? fn(m) : m)) }))
  const go = (t: Tab) => nav({ tab: t, openId: null, editId: null })
  const setOpenId = (id: string) => nav({ ...view, openId: id })

  return (
    <Frame>
      <TopBar>
        <Brand />
        {auth.cloud && <Account auth={auth} />}
      </TopBar>
      {auth.error && <p className={note}>서버에 저장하지 못했어요: {auth.error}</p>}
      <Main>
        {open ? (
          <MatchDetail
            m={open}
            db={db}
            setDb={setDb}
            patch={(fn) => patchMatch(open.id, fn)}
            back={back}
            edit={() => nav({ tab: 'new', openId: null, editId: open.id })}
          />
        ) : tab === 'home' ? (
          <Home
            matches={matches}
            upcoming={upcoming}
            onOpen={setOpenId}
            onNew={() => go('new')}
            onSettle={() => go('settle')}
          />
        ) : tab === 'schedule' ? (
          <Schedule matches={matches} onOpen={setOpenId} />
        ) : tab === 'new' ? (
          <MatchForm
            key={editing?.id || 'new'}
            db={db}
            setDb={setDb}
            editing={editing}
            shared={auth.sharedCourts}
            addShared={auth.addSharedCourt}
            done={(id) => nav({ tab: 'schedule', openId: id, editId: null }, true)}
          />
        ) : tab === 'guests' ? (
          <Guests db={db} setDb={setDb} />
        ) : (
          <Settle
            matches={matches}
            onOpen={setOpenId}
            account={db.account}
            setAccount={(account) => setDb((d) => ({ ...d, account }))}
          />
        )}
      </Main>
      <ToTop />
      <nav className="fixed bottom-0 left-1/2 grid w-full max-w-560 -translate-x-1/2 grid-cols-5 gap-4 bg-card px-10 pt-8 pb-[calc(8px+env(safe-area-inset-bottom))] shadow-bar">
        {TABS.map(([k, l, icon]) => (
          <button
            key={k}
            onClick={() => go(k)}
            className={cn(
              'flex flex-col items-center gap-3 pt-6 pb-5 font-pixel text-11 whitespace-nowrap text-mute',
              tab === k && !open && 'bg-ball text-ink shadow-edge',
            )}
          >
            <Px name={icon} size={18} />
            {l}
          </button>
        ))}
      </nav>
    </Frame>
  )
}
