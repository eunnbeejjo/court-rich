import { useEffect, useState } from 'react'
import type { Auth } from '../lib/store'
import { cn, link, underline } from '../lib/ui'
import { Px } from './Pixel'

// 헤더 오른쪽 내 계정 버튼: 누르면 아이디 · 자동 저장 상태 · 로그아웃
// 평소엔 아이디만, 저장 중이거나 실패했을 때만 상태를 옆에 띄운다
export function Account({ auth }: { auth: Auth }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [open])
  const state = auth.error ? '저장 실패' : auth.saving ? '저장 중…' : ''
  return (
    <div className="relative ml-auto flex-none" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((x) => !x)}
        className="flex items-center gap-5 bg-white px-9 py-4 font-pixel text-11 text-ink shadow-edge-soft"
      >
        <Px name="people" size={9} />
        {auth.name}
        {state && (
          <em className={cn('ml-2 not-italic', auth.error ? 'text-red' : 'text-mute')}>{state}</em>
        )}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute top-[calc(100%+8px)] right-0 z-20 flex w-220 flex-col gap-8 bg-card p-12 text-12 shadow-card"
        >
          <p className="text-mute">
            <small className="block text-10">로그인 아이디</small>
            <b className="text-13 text-ink">{auth.name}</b>
          </p>
          <p className={auth.error ? 'text-red' : 'text-mute'}>
            {auth.error
              ? '서버에 저장하지 못했어요. 인터넷 연결을 확인해 주세요.'
              : auth.saving
                ? '저장하는 중이에요…'
                : '바꾼 내용은 자동으로 저장돼요. 다른 기기에서 로그인해도 그대로 보여요.'}
          </p>
          <button
            type="button"
            className={cn(link, underline, 'self-start')}
            onClick={auth.signOut}
          >
            로그아웃
          </button>
        </div>
      )}
    </div>
  )
}
