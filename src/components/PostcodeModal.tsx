import { useEffect, useRef, useState } from 'react'
import { note } from '../lib/ui'
import { Modal } from './Modal'

// 카카오(다음) 우편번호 서비스: 키 없이 무료로 쓸 수 있는 주소 검색
// https://postcode.map.daum.net/guide
const SRC = 'https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js'

interface PostcodeData {
  roadAddress: string
  jibunAddress: string
  autoJibunAddress: string
  buildingName: string
  userSelectedType: 'R' | 'J'
}
interface PostcodeCtor {
  new (opts: { oncomplete: (d: PostcodeData) => void; width: string; height: string }): {
    embed: (el: HTMLElement) => void
  }
}
declare global {
  interface Window {
    daum?: { Postcode: PostcodeCtor }
  }
}

let loading: Promise<void> | null = null
const load = () => {
  if (window.daum?.Postcode) return Promise.resolve()
  loading ??= new Promise<void>((resolve, reject) => {
    const s = Object.assign(document.createElement('script'), { src: SRC, async: true })
    s.onload = () => resolve()
    s.onerror = () => {
      loading = null
      reject(new Error('주소 검색을 불러오지 못했어요.'))
    }
    document.head.appendChild(s)
  })
  return loading
}

export interface PickedAddress {
  address: string
  buildingName: string
}

export function PostcodeModal({
  onPick,
  onClose,
}: {
  onPick: (a: PickedAddress) => void
  onClose: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const pick = useRef(onPick)
  useEffect(() => {
    pick.current = onPick
  })
  const [err, setErr] = useState('')

  useEffect(() => {
    let alive = true
    load().then(
      () => {
        if (!alive || !box.current || !window.daum) return
        new window.daum.Postcode({
          width: '100%',
          height: '100%',
          oncomplete: (d) => {
            const address =
              d.userSelectedType === 'J' ? d.jibunAddress || d.autoJibunAddress : d.roadAddress
            pick.current({
              address: address || d.roadAddress || d.jibunAddress,
              buildingName: d.buildingName,
            })
          },
        }).embed(box.current)
      },
      (e: Error) => {
        if (alive) setErr(e.message)
      },
    )
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])

  return (
    <Modal title="코트장 주소 검색" onClose={onClose}>
      {err ? <p className={note}>{err}</p> : <div className="min-h-0 flex-1" ref={box} />}
    </Modal>
  )
}

// 주소 칸 + 주소 검색 버튼 (칸을 눌러도 검색이 열린다)
export const AddressField = ({ value, onSearch }: { value: string; onSearch: () => void }) => (
  <div className="flex items-center gap-10">
    <input
      readOnly
      placeholder="주소 검색을 눌러 주세요"
      value={value}
      onClick={onSearch}
      className="flex-1"
    />
    <button
      type="button"
      onClick={onSearch}
      className="flex-none bg-sky px-10 py-8 font-pixel text-11 whitespace-nowrap text-ink shadow-edge active:translate-y-1"
    >
      주소 검색
    </button>
  </div>
)
