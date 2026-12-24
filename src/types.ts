export type MatchType = '단식' | '남복' | '여복' | '혼복' | '잡복'
export type MatchStatus = '예정' | '취소'
export type ParticipantStatus = '대기' | '확정' | '취소' | '노쇼'
export type Indoor = '' | '실내' | '실외'
export type Gender = '' | '남' | '여'

export interface Participant {
  id: string
  guestId: string
  name: string
  fee: number
  paid: number
  status: ParticipantStatus
}

export interface Match {
  id: string
  date: string // YYYY-MM-DD
  start: string // HH:mm
  end: string // HH:mm
  court: string
  address?: string // 도로명(또는 지번) 주소. 이전 데이터에는 없을 수 있음
  courtNo: string
  indoor: Indoor
  type: MatchType
  capacity: number // 호스트 포함
  hostPlays: boolean
  rent: number
  extra: number
  fee: number
  feeAuto: boolean
  source: string
  memo: string
  status: MatchStatus
  participants: Participant[]
  calTitle?: string
}

// 등록/수정 폼 상태: 숫자 칸은 입력 중에 문자열일 수 있다.
type NumField = 'capacity' | 'rent' | 'extra' | 'fee'
export type MatchDraft = Omit<Match, NumField | 'id' | 'status' | 'participants'> &
  { [K in NumField]: number | string } &
  Partial<Pick<Match, 'id' | 'status' | 'participants'>>

export interface Guest {
  id: string
  name: string
  gender: Gender
  level: string
  group: string
  fav: boolean
  note: string
}

export interface Court {
  name: string
  address: string
}

export interface DB {
  matches: Match[]
  guests: Guest[]
  courts: Court[]
  account: string
}
