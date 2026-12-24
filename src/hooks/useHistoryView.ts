import { useEffect, useRef, useState } from 'react'

export type Tab = 'home' | 'schedule' | 'new' | 'guests' | 'settle'

// ── 화면 이동을 브라우저 기록에 남겨서 스와이프·뒤로가기 버튼으로 돌아갈 수 있게 한다 ──
export interface View { tab: Tab; openId: string | null; editId: string | null }
interface HistState { view: View; depth: number }
const HOME: View = { tab: 'home', openId: null, editId: null }
const sameView = (a: View, b: View) => a.tab === b.tab && a.openId === b.openId && a.editId === b.editId
const readState = (): HistState | null => {
  const s = history.state as HistState | null
  return s && s.view ? s : null
}

export function useHistoryView() {
  const [state, setState] = useState<HistState>(() => readState() || { view: HOME, depth: 0 })
  const cur = useRef(state)
  cur.current = state

  useEffect(() => {
    if (!readState()) history.replaceState(cur.current, '')
    const onPop = () => setState(readState() || { view: HOME, depth: 0 })
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // 홈 화면에 추가해 앱처럼 열면 브라우저 스와이프가 없어서, 왼쪽 끝에서 오른쪽으로 밀면 뒤로 간다.
  useEffect(() => {
    const standalone = matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (!standalone) return
    let sx = 0, sy = 0, tracking = false
    const start = (e: TouchEvent) => {
      const t = e.touches[0]
      tracking = t.clientX < 28 && cur.current.depth > 0
      sx = t.clientX; sy = t.clientY
    }
    const end = (e: TouchEvent) => {
      if (!tracking) return
      tracking = false
      const t = e.changedTouches[0]
      const dx = t.clientX - sx, dy = Math.abs(t.clientY - sy)
      if (dx > 70 && dy < dx * 0.6) history.back()
    }
    window.addEventListener('touchstart', start, { passive: true })
    window.addEventListener('touchend', end, { passive: true })
    return () => { window.removeEventListener('touchstart', start); window.removeEventListener('touchend', end) }
  }, [])

  const nav = (view: View, replace = false) => {
    const prev = cur.current
    if (sameView(prev.view, view)) return
    const next: HistState = { view, depth: replace ? prev.depth : prev.depth + 1 }
    if (replace) history.replaceState(next, ''); else history.pushState(next, '')
    setState(next)
    window.scrollTo(0, 0)
  }
  // 앱 안에서 이동한 기록이 있으면 브라우저 뒤로가기, 없으면(새로고침 직후) 목록으로
  const back = () => {
    const prev = cur.current
    if (prev.depth > 0) history.back()
    else nav({ ...prev.view, openId: null, editId: null }, true)
  }
  return { view: state.view, nav, back }
}
