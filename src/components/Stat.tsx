import type { ReactNode } from 'react'
import { cn, pressable } from '../lib/ui'

const TONES = {
  card: 'bg-card',
  sky: 'bg-sky',
  mint: 'bg-mint',
  peach: 'bg-peach',
  pink: 'bg-pink',
}
export type Tone = keyof typeof TONES

// 숫자 카드: 제목 위, 값 아래. note는 제목 줄 오른쪽(미납자 이름 등), onClick이 있으면 눌러서 이동
export const Stat = ({
  label,
  v,
  warn,
  note,
  tone = 'card',
  onClick,
}: {
  label: string
  v: string
  warn?: boolean
  note?: string
  tone?: Tone
  onClick?: () => void
}) => {
  const body = (
    <>
      <span
        className={cn(
          'mb-1 truncate text-11 text-mute',
          note ? 'flex gap-8' : 'block',
          onClick && "after:text-faint after:content-['_›']",
        )}
      >
        {label}
        {note && <small className="min-w-0 flex-1 truncate text-right text-11">{note}</small>}
      </span>
      <em className={cn('block font-pixel text-17 leading-[1.3] not-italic', warn && 'text-red')}>
        {v}
      </em>
    </>
  )
  const cls = cn('min-w-0 px-12 py-10 shadow-card', TONES[tone])
  return onClick ? (
    <button className={cn(cls, 'w-full text-left', pressable)} onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  )
}

// 숫자 카드 2×2 묶음
export const Stats = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn('mx-2 mt-10 mb-14 grid grid-cols-2 gap-12', className)}>{children}</div>
)
