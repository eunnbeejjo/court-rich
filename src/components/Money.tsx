import type { ReactNode } from 'react'
import { cn } from '../lib/ui'

const STEPS: [number, string][] = [
  [10000, '+1만'],
  [5000, '+5천'],
  [1000, '+1천'],
]
const step = 'bg-mint px-8 py-3 font-pixel text-11 text-ink shadow-edge-soft active:translate-y-1'

// 금액 입력: 직접 입력도 되고, +1만/+5천/+1천 버튼으로 쌓아 올릴 수도 있다.
// compact: 입력칸과 +1천 버튼을 한 줄에 (공값처럼 천 원 단위로 적은 금액용)
// extra: 버튼 줄 오른쪽 끝에 붙일 것 (대관료의 '무료' 체크)
export function Money({
  label,
  value,
  onChange,
  disabled,
  compact,
  extra,
}: {
  label: ReactNode
  value: number | string
  onChange: (v: number | string) => void
  disabled?: boolean
  compact?: boolean
  extra?: ReactNode
}) {
  const n = +value || 0
  // 숫자 칸 대신 텍스트 칸: 쉼표를 붙여 보여주고, 입력에서는 숫자만 골라낸다.
  const input = (
    <span className="relative block min-w-0 flex-1">
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        disabled={disabled}
        className="pr-28 text-right font-pixel text-16"
        value={value === '' ? '' : n.toLocaleString('ko-KR')}
        onChange={(e) => {
          const d = e.target.value.replace(/\D/g, '')
          onChange(d === '' ? '' : +d)
        }}
      />
      <i className="pointer-events-none absolute top-1/2 right-10 -translate-y-1/2 text-11 text-mute not-italic">
        원
      </i>
    </span>
  )
  const reset = (
    <button
      type="button"
      className={cn(step, 'bg-card text-mute disabled:opacity-45')}
      onClick={() => onChange(0)}
      disabled={n === 0}
    >
      초기화
    </button>
  )
  if (compact) {
    return (
      <label>
        <span>{label}</span>
        <div className="flex items-center gap-8">
          {input}
          <button type="button" className={step} onClick={() => onChange(n + 1000)}>
            +1천
          </button>
          {reset}
        </div>
      </label>
    )
  }
  return (
    <div className="flex flex-col gap-6">
      <label>
        <span>{label}</span>
        {input}
      </label>
      {(!disabled || extra) && (
        <div className="flex flex-wrap gap-8 px-2">
          {!disabled &&
            STEPS.map(([d, t]) => (
              <button type="button" key={d} className={step} onClick={() => onChange(n + d)}>
                {t}
              </button>
            ))}
          {!disabled && reset}
          {extra && <span className="ml-auto flex items-center">{extra}</span>}
        </div>
      )}
    </div>
  )
}
