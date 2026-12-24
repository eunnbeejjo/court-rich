export type MatchType = '단식' | '남복' | '여복' | '혼복' | '잡복'
export type MatchStatus = '예정' | '취소'
export type ParticipantStatus = '대기' | '확정'
export type Indoor = '' | '실내' | '실외'
export type Gender = '' | '남' | '여'

export interface Participant {
  id: string
  guestId: string
  name: string
  fee: number
  paid: number
  paidAt?: string // 내가 입금 확인을 누른 시각 (참가비 0원이어도 확인 여부를 구분)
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
  capacity: number // 나(호스트) 포함
  hostPlays: boolean
  free?: boolean // 무료 코트 (대관료 없음)
  rent: number
  extra: number
  fee: number
  feeAuto: boolean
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
  name: string // 앱에서 쓰는 이름. 공용 목록에선 정식 이름
  address: string
  tag?: string // 공용 목록의 짧은 이름 (예: 수내). 있으면 이걸로 보여주고 경기에 넣는다
  shared?: boolean // 공용 목록에서 온 코트장
}

export interface DB {
  matches: Match[]
  guests: Guest[]
  courts: Court[]
  hiddenCourts?: string[] // 내 목록에서 숨긴 공용 코트장 (태그)
  courtOrder?: string[] // 코트장 관리에서 정한 순서 (태그)
  account: string
}
