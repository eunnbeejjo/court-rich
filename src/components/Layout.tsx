import type { ReactNode } from 'react'

// 앱 틀: 가운데 정렬된 화면 · 상단 헤더 · 본문. 아이폰 노치/홈 막대 영역(safe-area)만큼 띄운다.
export const Frame = ({ children }: { children: ReactNode }) => (
  <div className="mx-auto min-h-screen max-w-560 pb-[calc(76px+env(safe-area-inset-bottom))]">
    {children}
  </div>
)

export const TopBar = ({ children }: { children: ReactNode }) => (
  <header className="flex items-center gap-10 pt-[calc(22px+env(safe-area-inset-top))] pr-[calc(16px+env(safe-area-inset-right))] pb-6 pl-[calc(16px+env(safe-area-inset-left))]">
    {children}
  </header>
)

export const Main = ({ children }: { children: ReactNode }) => (
  <main className="pt-8 pr-[calc(14px+env(safe-area-inset-right))] pl-[calc(14px+env(safe-area-inset-left))]">
    {children}
  </main>
)
