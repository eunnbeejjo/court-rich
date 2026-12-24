import { uid } from './utils'
import type { Guest, MatchDraft, MatchType, ParticipantStatus } from './types'

// 새로 만들 때 쓰는 기본값과 선택지
export const P_STATUS: ParticipantStatus[] = ['대기', '확정']
export const DURATIONS = [1, 2, 3, 4]
// 등록 화면 경기 종류 칩: 자주 쓰는 순서, 한 글자 표시 (저장 값은 '혼복' 등 그대로)
export const TYPE_CHIPS: [MatchType, string][] = [
  ['혼복', '혼'],
  ['여복', '여'],
  ['남복', '남'],
  ['단식', '단'],
  ['잡복', '잡'],
]
export const newGuest = (name: string): Guest => ({
  id: uid(),
  name,
  gender: '',
  level: '',
  group: '',
  fav: false,
  note: '',
})
export const blank = (): MatchDraft => ({
  date: '',
  start: '18:00',
  end: '20:00',
  court: '',
  address: '',
  courtNo: '',
  indoor: '',
  type: '혼복',
  capacity: 4,
  hostPlays: true,
  free: false,
  rent: 0,
  extra: 0,
  fee: 0,
  feeAuto: true,
  memo: '',
})
