import { Px } from './Pixel'

// 항상 떠 있는 맨 위로 버튼
export const ToTop = () => (
  <button className="totop" aria-label="맨 위로" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
    <Px name="up" size={18} />
  </button>
)
