import { useEffect, useState } from 'react'
import type { Court } from '../lib/types'
import { PostcodeModal } from './PostcodeModal'

export const courtKey = (c: Court) => c.tag || c.name

// 등록된 코트장 관리: 순서 바꾸기, 추가, 삭제(내가 등록한 것) / 숨기기(공용 목록)
export function CourtManager({ courts, hidden, onMove, onRemove, onRestore, onAdd, onClose }: {
  courts: Court[]
  hidden: Court[]
  onMove: (index: number, dir: -1 | 1) => void
  onRemove: (c: Court) => void
  onRestore: (c: Court) => void
  onAdd: (c: Court) => string | void // 문제가 있으면 안내 문구를 돌려준다
  onClose: () => void
}) {
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [searching, setSearching] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !searching && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose, searching])

  const add = () => {
    const n = name.trim()
    if (!n) return setErr('코트장 이름을 넣어 주세요.')
    if (!address) return setErr('주소를 검색해서 넣어 주세요.')
    const problem = onAdd({ name: n, address })
    if (problem) return setErr(problem)
    setName(''); setAddress(''); setErr('')
  }

  return (
    <>
    <div className="modal" role="dialog" aria-modal="true" aria-label="코트장 관리" onClick={onClose}>
      <div className="sheet manage" onClick={(e) => e.stopPropagation()}>
        <div className="row"><b>코트장 관리</b><button type="button" className="link" onClick={onClose}>닫기</button></div>
        <small className="hint">위아래로 순서를 바꾸면 등록 화면에 그 순서대로 보여요. 공용 코트장은 내 목록에서만 숨겨져요.</small>

        <ul className="court-list">
          {courts.map((c, i) => (
            <li key={courtKey(c)}>
              <div className="name">
                <b>{courtKey(c)}</b>{c.shared && <span className="chip">공용</span>}
                <small>{c.address || '주소 없음'}</small>
              </div>
              <div className="ops">
                <button type="button" aria-label={`${courtKey(c)} 위로`} disabled={i === 0} onClick={() => onMove(i, -1)}>▲</button>
                <button type="button" aria-label={`${courtKey(c)} 아래로`} disabled={i === courts.length - 1} onClick={() => onMove(i, 1)}>▼</button>
                <button type="button" className="link" onClick={() => onRemove(c)}>{c.shared ? '숨기기' : '삭제'}</button>
              </div>
            </li>
          ))}
          {courts.length === 0 && <li className="empty small">목록이 비어 있어요. 아래에서 추가해 보세요.</li>}
        </ul>

        {hidden.length > 0 && (
          <div className="hidden-courts">
            <small className="hint">숨긴 코트장 · 누르면 다시 보여요</small>
            <div className="chips">
              {hidden.map((c) => (
                <button type="button" key={courtKey(c)} onClick={() => onRestore(c)} aria-label={`${courtKey(c)} 다시 보이기`}>+ {courtKey(c)}</button>
              ))}
            </div>
          </div>
        )}

        <div className="court-add">
          <small className="hint">새 코트장 추가</small>
          <input placeholder="코트장 이름 (예: 우리동네 테니스장)" value={name} onChange={(e) => setName(e.target.value)} />
          <div className="addr">
            <input readOnly placeholder="주소 검색을 눌러 주세요" value={address} onClick={() => setSearching(true)} />
            <button type="button" onClick={() => setSearching(true)}>주소 검색</button>
          </div>
          {err && <p className="note">{err}</p>}
          <button type="button" className="cta" onClick={add}>추가</button>
        </div>
      </div>
    </div>
      {searching && (
        <PostcodeModal onClose={() => setSearching(false)} onPick={({ address: a, buildingName }) => {
          setAddress(a)
          setName((n) => n.trim() ? n : buildingName)
          setSearching(false)
        }} />
      )}
    </>
  )
}
