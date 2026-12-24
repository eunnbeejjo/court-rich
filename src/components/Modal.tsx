import type { ReactNode } from 'react'
import { cn, link, row } from '../lib/ui'

// 아래에서 올라오는 시트. 바깥(어두운 부분)을 누르면 닫힌다.
// fit: 내용 높이만큼만 (기본은 화면의 85% 높이로 고정)
export function Modal({
  title,
  onClose,
  fit,
  children,
}: {
  title: string
  onClose: () => void
  fit?: boolean
  children: ReactNode
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-10 flex items-end justify-center bg-[rgb(70_65_92/0.4)]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'flex w-full max-w-560 flex-col gap-10 bg-card px-16 pt-14 pb-[calc(14px+env(safe-area-inset-bottom))] shadow-sheet',
          fit ? 'max-h-[85dvh] overflow-y-auto' : 'h-[85dvh]',
        )}
      >
        <div className={row}>
          <b>{title}</b>
          <button type="button" className={link} onClick={onClose}>
            닫기
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
