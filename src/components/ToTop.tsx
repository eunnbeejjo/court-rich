import { Px } from './Pixel'

// 항상 떠 있는 맨 위로 버튼: 하단 탭 바로 위 오른쪽 (넓은 화면에선 560px 틀 안쪽에 붙는다)
export const ToTop = () => (
  <button
    aria-label="맨 위로"
    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    className="fixed right-[max(14px,calc(50%-266px))] bottom-[calc(80px+env(safe-area-inset-bottom))] z-5 grid size-32 place-items-center bg-card/90 pb-2 text-mute shadow-edge-soft active:translate-y-1"
  >
    <Px name="up" size={18} />
  </button>
)
