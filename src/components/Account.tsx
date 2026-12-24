import { useEffect, useState } from 'react'
import type { Auth } from '../lib/store'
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
    <div className="account" onClick={(e) => e.stopPropagation()}>
      <button type="button" className={`me ${auth.error ? 'err' : ''}`} aria-expanded={open} onClick={() => setOpen((x) => !x)}>
        <Px name="people" size={9} />{auth.name}{state && <em>{state}</em>}
      </button>
      {open && (
        <div className="menu" role="menu">
          <p><small>로그인 아이디</small><b>{auth.name}</b></p>
          <p className={auth.error ? 'bad' : ''}>
            {auth.error ? '서버에 저장하지 못했어요. 인터넷 연결을 확인해 주세요.'
              : auth.saving ? '저장하는 중이에요…'
              : '바꾼 내용은 자동으로 저장돼요. 다른 기기에서 로그인해도 그대로 보여요.'}
          </p>
          <button type="button" className="link" onClick={auth.signOut}>로그아웃</button>
        </div>
      )}
    </div>
  )
}
