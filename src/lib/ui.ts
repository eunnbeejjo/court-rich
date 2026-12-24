// 여러 화면에서 같이 쓰는 Tailwind 클래스 묶음과 cn() 도우미
import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// styles.css @theme에 새로 만든 글자 크기·그림자 이름을 알려줘야 겹칠 때 뒤엣것이 이긴다
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['10', '11', '12', '13', '14', '15', '16', '17'],
      shadow: ['edge', 'edge-soft', 'card', 'cta', 'bar', 'sheet'],
    },
  },
})

/** 조건부 클래스 합치기. 같은 속성이 겹치면 뒤에 쓴 클래스가 이긴다. */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))

/** 한 줄 양끝 정렬 (제목 ↔ 버튼 등) */
export const row = 'flex items-center justify-between gap-8 *:min-w-0'
/** 2열 입력 */
export const two = 'grid grid-cols-2 gap-10 *:min-w-0'
/** 작은 회색 설명 글씨 */
export const sub = 'text-12 text-mute'
export const hint = 'text-11 font-normal text-mute'
/** 경고 문구 (ok면 초록) */
export const note = 'mx-4 mt-4 mb-12 text-12 text-red'
/** 빈 목록 안내 */
export const empty = 'my-12 py-28 text-center font-pixel text-12 text-faint'
export const h2 = 'my-4 font-pixel text-17 font-bold tracking-[-0.3px]'

/** 흰 카드 (진한 픽셀 테두리 + 그림자) */
export const card = 'mx-2 mb-14 w-[calc(100%-4px)] bg-card px-13 py-11 text-left shadow-card'
export const pressable = 'active:translate-2 active:shadow-edge'

/** 크게 누르는 주 버튼 */
export const cta =
  'bg-ink px-16 py-9 font-pixel text-13 text-white shadow-cta active:translate-2 active:shadow-edge'
/** 작은 픽셀 버튼 (세그먼트·동작 버튼), on이면 공 색 */
export const btn =
  'inline-flex items-center justify-center bg-card px-10 py-5 font-pixel text-11 text-ink no-underline shadow-edge-soft active:translate-y-1'
export const btnOn = 'bg-ball shadow-edge'
/** 버튼 줄 */
export const acts = 'mx-2 my-10 flex flex-wrap gap-8'
export const seg = 'mx-2 mt-2 mb-14 flex gap-8'
/** 글자만 있는 버튼 */
export const link = 'text-12 text-mute'
export const underline = 'underline underline-offset-2'
/** 체크박스 + 글자 한 줄 */
export const check = 'flex-row items-center gap-8 text-12'
/** 칩 모양 (작은 꼬리표) */
export const chip =
  'bg-lav px-7 py-1 font-pixel text-11 whitespace-nowrap text-ink ring-1 ring-edge2'
export const chipOk = 'bg-ok-bg text-ok'
