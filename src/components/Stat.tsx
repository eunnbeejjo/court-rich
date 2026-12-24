// 숫자 카드: 제목 위, 값 아래. note는 제목 줄 오른쪽(미납자 이름 등), onClick이 있으면 눌러서 이동
export const Stat = ({ label, v, warn, note, onClick }: { label: string; v: string; warn?: boolean; note?: string; onClick?: () => void }) => {
  const body = <><span className={note ? 'split' : undefined}>{label}{note && <small className="who">{note}</small>}</span><em>{v}</em></>
  const cls = `stat ${warn ? 'warn' : ''}`
  return onClick ? <button className={`${cls} go`} onClick={onClick}>{body}</button> : <div className={cls}>{body}</div>
}
