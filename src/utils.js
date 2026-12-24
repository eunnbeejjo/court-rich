export const won = (n) => `${(n || 0).toLocaleString('ko-KR')}원`
export const DAYS = ['일', '월', '화', '수', '목', '금', '토']
export const TYPES = ['단식', '남복', '여복', '혼복', '잡복']
export const uid = () => Math.random().toString(36).slice(2, 9)

export const fmtDate = (d) => {
  if (!d) return ''
  const [y, m, day] = d.split('-').map(Number)
  return `${m}월 ${day}일 ${DAYS[new Date(y, m - 1, day).getDay()]}요일`
}
export const hours = (s, e) => {
  if (!s || !e) return 0
  const [a, b] = [s, e].map((t) => t.split(':').reduce((h, m) => h * 60 + +m))
  return Math.max(0, (b - a) / 60)
}
export const startsAt = (m) => new Date(`${m.date}T${m.start || '00:00'}`)
export const isUpcoming = (m) => m.status !== '취소' && startsAt(m) >= new Date()

export const totalCost = (m) => (+m.rent || 0) + (+m.extra || 0)
export const autoFee = (m) =>
  m.capacity > 0 ? Math.ceil(totalCost(m) / m.capacity / 100) * 100 : 0

// 호스트 본인 부담금은 게스트 미수금과 분리해서 계산한다.
export function summarize(m) {
  const going = m.participants.filter((p) => p.status !== '취소')
  const receivable = going.reduce((s, p) => s + p.fee, 0)
  const paid = going.reduce((s, p) => s + Math.min(p.paid, p.fee), 0)
  const unpaidGuests = going.filter((p) => p.paid < p.fee)
  const seats = (m.hostPlays ? 1 : 0) + going.length
  const hostShare = m.hostPlays ? m.fee : 0
  return {
    receivable, paid, unpaid: receivable - paid, unpaidGuests, seats,
    needed: Math.max(0, m.capacity - seats),
    full: seats >= m.capacity,
    settled: receivable > 0 && receivable === paid,
    hostShare,
    hostCost: totalCost(m) - paid, // 입금 반영 후 호스트 실제 부담
  }
}
export const payState = (p) =>
  p.paid <= 0 ? '미입금' : p.paid < p.fee ? '부분 입금' : '입금 완료'

// ── 캘린더 내보내기 ──
const range = (m) => {
  const s = startsAt(m)
  const e = new Date(`${m.date}T${m.end || m.start || '00:00'}`)
  if (e <= s) e.setDate(e.getDate() + 1) // 자정을 넘기는 경기
  return [s, e]
}
const utc = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
// 기본 이름: 코트장 + 시작 시각 (예: 양벌돔20시, 양벌돔20시30분). m.calTitle이 있으면 그걸 쓴다.
export const defaultCalTitle = (m) => {
  const [h, min] = (m.start || '00:00').split(':').map(Number)
  return `${m.court}${h}시${min ? `${min}분` : ''}`
}
export const calTitle = (m) => m.calTitle?.trim() || defaultCalTitle(m)
const calPlace = (m) => `${m.court}${m.courtNo ? ` ${m.courtNo}번 코트` : ''}${m.indoor ? ` (${m.indoor})` : ''}`
const calNote = (m) => {
  const going = m.participants.filter((p) => p.status !== '취소').map((p) => p.name)
  return [`참가비 ${won(m.fee)} · 모집 ${m.capacity}명`, going.length && `게스트: ${going.join(', ')}`, m.memo]
    .filter(Boolean).join('\n')
}
const esc = (t) => String(t).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1')

export function icsText(list) {
  const now = utc(new Date())
  const events = list.map((m) => {
    const [s, e] = range(m)
    return [
      'BEGIN:VEVENT', `UID:${m.id}@court-rich`, `DTSTAMP:${now}`, `DTSTART:${utc(s)}`, `DTEND:${utc(e)}`,
      `SUMMARY:${esc(calTitle(m))}`, `LOCATION:${esc(calPlace(m))}`, `DESCRIPTION:${esc(calNote(m))}`,
      m.status === '취소' ? 'STATUS:CANCELLED' : 'STATUS:CONFIRMED',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:테니스 경기', 'TRIGGER:-PT1H', 'END:VALARM',
      'END:VEVENT',
    ].join('\r\n')
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//court-rich//KO', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n')
}

export function downloadIcs(list, name) {
  const url = URL.createObjectURL(new Blob([icsText(list)], { type: 'text/calendar;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `${name}.ics` })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function googleCalUrl(m) {
  const [s, e] = range(m)
  const q = new URLSearchParams({ action: 'TEMPLATE', text: calTitle(m), dates: `${utc(s)}/${utc(e)}`, location: calPlace(m), details: calNote(m) })
  return `https://calendar.google.com/calendar/render?${q}`
}

export const recruitText = (m, s) =>
  `🎾 테니스 게스트 모집\n\n📅 ${fmtDate(m.date)} ${m.start}~${m.end}\n📍 ${m.court}${m.courtNo ? ` ${m.courtNo}번 코트` : ''}${m.indoor ? ` (${m.indoor})` : ''}\n👥 ${m.type} · ${s.needed}명 모집\n💰 참가비 ${won(m.fee)}\n\n참여하실 분은 댓글/연락 주세요!`
export const dunText = (m, p, account) =>
  `안녕하세요! ${fmtDate(m.date)} ${m.start} ${m.court} 경기 참가비 ${won(p.fee - p.paid)} 입금 부탁드려요 🙏\n계좌: ${account || '(계좌번호 입력)'}`
