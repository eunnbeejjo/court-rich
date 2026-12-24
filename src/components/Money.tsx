import type { ReactNode } from 'react'

const STEPS: [number, string][] = [[10000, '+1만'], [5000, '+5천'], [1000, '+1천']]

// 금액 입력: 직접 입력도 되고, +1만/+5천/+1천 버튼으로 쌓아 올릴 수도 있다.
// compact: 입력칸과 +1천 버튼을 한 줄에 (공값처럼 천 원 단위로 적은 금액용)
// extra: 버튼 줄 오른쪽 끝에 붙일 것 (대관료의 '무료' 체크)
export function Money({ label, value, onChange, disabled, compact, extra }: {
  label: ReactNode; value: number | string; onChange: (v: number | string) => void
  disabled?: boolean; compact?: boolean; extra?: ReactNode
}) {
  const n = +value || 0
  // 숫자 칸 대신 텍스트 칸: 쉼표를 붙여 보여주고, 입력에서는 숫자만 골라낸다.
  const input = (
    <span className="wonin">
      <input type="text" inputMode="numeric" autoComplete="off" disabled={disabled}
        value={value === '' ? '' : n.toLocaleString('ko-KR')}
        onChange={(e) => { const d = e.target.value.replace(/\D/g, ''); onChange(d === '' ? '' : +d) }} />
      <i>원</i>
    </span>
  )
  const reset = <button type="button" className="reset" onClick={() => onChange(0)} disabled={n === 0}>초기화</button>
  if (compact) {
    return (
      <label className="money"><span>{label}</span>
        <div className="chips inline">
          {input}
          <button type="button" onClick={() => onChange(n + 1000)}>+1천</button>
          {reset}
        </div>
      </label>
    )
  }
  return (
    <div className="money">
      <label><span>{label}</span>{input}</label>
      {(!disabled || extra) && (
        <div className="chips">
          {!disabled && STEPS.map(([d, t]) => <button type="button" key={d} onClick={() => onChange(n + d)}>{t}</button>)}
          {!disabled && reset}
          {extra && <span className="chips-end">{extra}</span>}
        </div>
      )}
    </div>
  )
}
