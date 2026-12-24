import { useEffect, useState } from 'react'
import type { Court } from '../lib/types'
import { chip, cn, cta, hint, link, note, underline } from '../lib/ui'
import { AddressField, PostcodeModal } from './PostcodeModal'
import { Modal } from './Modal'

const courtKey = (c: Court) => c.tag || c.name
const item = 'mx-2 flex items-center gap-10 bg-white px-10 py-8 shadow-edge-soft'

// 등록된 코트장 관리: 순서 바꾸기, 추가, 삭제(내가 등록한 것) / 숨기기(공용 목록)
export function CourtManager({
  courts,
  hidden,
  onMove,
  onRemove,
  onRestore,
  onAdd,
  onClose,
}: {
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
    setName('')
    setAddress('')
    setErr('')
  }

  const arrow = 'size-26 bg-lav text-10 text-ink shadow-edge-soft disabled:opacity-35'
  return (
    <>
      <Modal title="코트장 관리" onClose={onClose} fit>
        <small className={hint}>
          위아래로 순서를 바꾸면 등록 화면에 그 순서대로 보여요. 공용 코트장은 내 목록에서만
          숨겨져요.
        </small>

        <ul className="flex flex-col gap-8">
          {courts.map((c, i) => (
            <li key={courtKey(c)} className={item}>
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-2">
                <b>{courtKey(c)}</b>
                {c.shared && <span className={chip}>공용</span>}
                <small className="basis-full truncate text-11 text-mute">
                  {c.address || '주소 없음'}
                </small>
              </div>
              <div className="flex flex-none items-center gap-4">
                <button
                  type="button"
                  className={arrow}
                  aria-label={`${courtKey(c)} 위로`}
                  disabled={i === 0}
                  onClick={() => onMove(i, -1)}
                >
                  ▲
                </button>
                <button
                  type="button"
                  className={arrow}
                  aria-label={`${courtKey(c)} 아래로`}
                  disabled={i === courts.length - 1}
                  onClick={() => onMove(i, 1)}
                >
                  ▼
                </button>
                <button
                  type="button"
                  className={cn(link, underline, 'ml-4 text-11')}
                  onClick={() => onRemove(c)}
                >
                  {c.shared ? '숨기기' : '삭제'}
                </button>
              </div>
            </li>
          ))}
          {courts.length === 0 && (
            <li
              className={cn(item, 'block pt-14 pb-6 text-center text-12 leading-[1.6] text-faint')}
            >
              목록이 비어 있어요. 아래에서 추가해 보세요.
            </li>
          )}
        </ul>

        {hidden.length > 0 && (
          <div>
            <small className={hint}>숨긴 코트장 · 누르면 다시 보여요</small>
            <div className="flex flex-wrap gap-8">
              {hidden.map((c) => (
                <button
                  type="button"
                  key={courtKey(c)}
                  onClick={() => onRestore(c)}
                  aria-label={`${courtKey(c)} 다시 보이기`}
                  className="px-8 py-3 font-pixel text-11 text-mute outline-2 -outline-offset-2 outline-edge2 outline-dashed"
                >
                  + {courtKey(c)}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-6 border-t-2 border-dashed border-edge2 pt-4">
          <small className={hint}>새 코트장 추가</small>
          <input
            placeholder="코트장 이름 (예: 우리동네 테니스장)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <AddressField value={address} onSearch={() => setSearching(true)} />
          {err && <p className={note}>{err}</p>}
          <button type="button" className={cn(cta, 'self-end')} onClick={add}>
            추가
          </button>
        </div>
      </Modal>
      {searching && (
        <PostcodeModal
          onClose={() => setSearching(false)}
          onPick={({ address: a, buildingName }) => {
            setAddress(a)
            setName((n) => (n.trim() ? n : buildingName))
            setSearching(false)
          }}
        />
      )}
    </>
  )
}
