import type { Match, MatchType, Participant } from './types'

export const won = (n: number | undefined) => `${(n || 0).toLocaleString('ko-KR')}원`
export const DAYS = ['일', '월', '화', '수', '목', '금', '토'] as const
export const TYPES: readonly MatchType[] = ['단식', '남복', '여복', '혼복', '잡복']
export const uid = () => Math.random().toString(36).slice(2, 9)

export const fmtDate = (d: string) => {
  if (!d) return ''
  const [y, m, day] = d.split('-').map(Number)
  return `${m}월 ${day}일 ${DAYS[new Date(y, m - 1, day).getDay()]}요일`
}
const toMin = (t: string) => t.split(':').reduce((h, m) => h * 60 + +m, 0)
export const hours = (s: string, e: string) => {
  if (!s || !e) return 0
  const a = toMin(s)
  let b = toMin(e)
  if (b < a) b += 24 * 60 // 자정을 넘기는 경기 (22:00~00:00 → 2시간)
  return (b - a) / 60
}
// 시작 시각 + n시간 (24시를 넘으면 다음 날 시각으로)
export const addHours = (start: string, n: number) => {
  const t = (((toMin(start || '00:00') + Math.round(n * 60)) % 1440) + 1440) % 1440
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}
type When = Pick<Match, 'date' | 'start'>
export const startsAt = (m: When) => new Date(`${m.date}T${m.start || '00:00'}`)
export const isUpcoming = (m: Match) => m.status !== '취소' && startsAt(m) >= new Date()

// 폼 입력 중에는 숫자 칸이 문자열일 수 있어서 Number로 받는다.
type Cost = { rent: number | string; extra: number | string }
export const totalCost = (m: Cost) => (+m.rent || 0) + (+m.extra || 0)
export const autoFee = (m: Cost & { capacity: number | string }) => {
  const cap = +m.capacity
  return cap > 0 ? Math.ceil(totalCost(m) / cap / 100) * 100 : 0
}

export interface Summary {
  receivable: number
  paid: number
  unpaid: number
  unpaidGuests: Participant[]
  seats: number
  needed: number
  full: boolean
  settled: boolean
  hostShare: number
  hostCost: number
}

// 입금 확인 여부: 확인을 눌렀거나, 예전 데이터처럼 참가비 이상 입금된 경우
export const isPaid = (p: Participant) => !!p.paidAt || (p.fee > 0 && p.paid >= p.fee)

// 호스트 본인 부담금은 게스트 미수금과 분리해서 계산한다.
export function summarize(m: Match): Summary {
  const going = m.participants
  const receivable = going.reduce((s, p) => s + p.fee, 0)
  const paid = going.reduce((s, p) => s + (isPaid(p) ? p.fee : Math.min(p.paid, p.fee)), 0)
  const unpaidGuests = going.filter((p) => p.fee > 0 && !isPaid(p)) // 참가비 없는 게스트는 받을 돈이 없음
  const seats = (m.hostPlays ? 1 : 0) + going.length
  const hostShare = m.hostPlays ? m.fee : 0
  return {
    receivable,
    paid,
    unpaid: receivable - paid,
    unpaidGuests,
    seats,
    needed: Math.max(0, m.capacity - seats),
    full: seats >= m.capacity,
    settled: receivable > 0 && receivable === paid,
    hostShare,
    hostCost: totalCost(m) - paid, // 입금 반영 후 호스트 실제 부담
  }
}
export const payState = (p: Participant) =>
  isPaid(p) ? '입금 완료' : p.paid > 0 ? '부분 입금' : '미입금'

// ── 캘린더 내보내기 ──
const range = (m: Match): [Date, Date] => {
  const s = startsAt(m)
  const e = new Date(`${m.date}T${m.end || m.start || '00:00'}`)
  if (e <= s) e.setDate(e.getDate() + 1) // 자정을 넘기는 경기
  return [s, e]
}
const utc = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
// 기본 이름: 코트장 + 시작 시각 + 코트 번호 (예: 양벌돔12시4번, 양벌돔20시30분3,4번).
// m.calTitle이 있으면 그걸 쓴다.
type CalFields = Pick<Match, 'court' | 'start' | 'courtNo'>
export const defaultCalTitle = (m: CalFields) => {
  const [h, min] = (m.start || '00:00').split(':').map(Number)
  const no = (m.courtNo || '').replace(/\s+/g, '').replace(/번$/, '')
  return `${m.court}${h}시${min ? `${min}분` : ''}${no ? `${no}번` : ''}`
}
export const calTitle = (m: CalFields & Pick<Match, 'calTitle'>) =>
  m.calTitle?.trim() || defaultCalTitle(m)
const courtLabel = (m: Match) =>
  `${m.court}${m.courtNo ? ` ${m.courtNo}번 코트` : ''}${m.indoor ? ` (${m.indoor})` : ''}`
// 주소가 있으면 캘린더 앱이 지도로 연결할 수 있게 주소를 장소로 쓴다.
const calPlace = (m: Match) => (m.address ? `${m.court}, ${m.address}` : courtLabel(m))
const calNote = (m: Match) => {
  const going = m.participants.map((p) => p.name)
  return [
    courtLabel(m),
    `참가비 ${m.fee > 0 ? won(m.fee) : '무료'} · 모집 ${m.capacity}명`,
    going.length && `게스트: ${going.join(', ')}`,
    m.memo,
  ]
    .filter(Boolean)
    .join('\n')
}
const esc = (t: string) =>
  t
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/([,;])/g, '\\$1')

export function icsText(list: Match[]) {
  const now = utc(new Date())
  const events = list.map((m) => {
    const [s, e] = range(m)
    return [
      'BEGIN:VEVENT',
      `UID:${m.id}@court-rich`,
      `DTSTAMP:${now}`,
      `DTSTART:${utc(s)}`,
      `DTEND:${utc(e)}`,
      `SUMMARY:${esc(calTitle(m))}`,
      `LOCATION:${esc(calPlace(m))}`,
      `DESCRIPTION:${esc(calNote(m))}`,
      m.status === '취소' ? 'STATUS:CANCELLED' : 'STATUS:CONFIRMED',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:테니스 경기',
      'TRIGGER:-PT1H',
      'END:VALARM',
      'END:VEVENT',
    ].join('\r\n')
  })
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//court-rich//KO',
    'CALSCALE:GREGORIAN',
    ...events,
    'END:VCALENDAR',
  ].join('\r\n')
}

export function downloadIcs(list: Match[], name: string) {
  const url = URL.createObjectURL(
    new Blob([icsText(list)], { type: 'text/calendar;charset=utf-8' }),
  )
  const a = Object.assign(document.createElement('a'), { href: url, download: `${name}.ics` })
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function googleCalUrl(m: Match) {
  const [s, e] = range(m)
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: calTitle(m),
    dates: `${utc(s)}/${utc(e)}`,
    location: calPlace(m),
    details: calNote(m),
  })
  return `https://calendar.google.com/calendar/render?${q}`
}

export const recruitText = (m: Match, s: Summary) =>
  `🎾 테니스 게스트 모집\n\n📅 ${fmtDate(m.date)} ${m.start}~${m.end}\n📍 ${courtLabel(m)}${m.address ? `\n    ${m.address}` : ''}\n👥 ${m.type} · ${s.needed}명 모집\n💰 참가비 ${m.fee > 0 ? won(m.fee) : '무료'}\n\n참여하실 분은 댓글/연락 주세요!`
// 아직 입금 확인 안 된 게스트 (참가비 없는 게스트는 제외)
export const unpaidOf = (m: Match) => m.participants.filter((p) => p.fee > 0 && !isPaid(p))
// "20:00" → "20시", "20:30" → "20시 30분"
const hourText = (t: string) => {
  const [h, mm] = t.split(':').map(Number)
  return `${h}시${mm ? ` ${mm}분` : ''}`
}
// 단톡방용 한 번에 보내는 입금 안내 (게스트마다 금액을 따로 정하지 않으니 경기 참가비 하나로 안내)
export const groupDunText = (m: Match, account: string) =>
  `🎾 ${fmtDate(m.date)} ${hourText(m.start)} ${m.court} 참가비 입금 부탁드립니다🙏\n1인 ${won(m.fee)}\n계좌: ${account || '(계좌번호 입력)'}`
