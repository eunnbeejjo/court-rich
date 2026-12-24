# 코트부자 (court-rich)

테니스 호스트의 코트 예약·모집·입금·환불 관리 앱. 기획서 1차 MVP 범위를 구현했습니다.

## 실행
Node 18 이상이 필요합니다 (`nvm use 24`).
```bash
npm install
npm run dev
npm run typecheck   # TypeScript 타입 검사 (build 시에도 실행됨)
```

## Supabase 연동
1. [supabase.com](https://supabase.com)에서 프로젝트 생성
2. SQL Editor에서 [`supabase/schema.sql`](supabase/schema.sql) 실행
3. `.env.example`을 `.env.local`로 복사하고 Project Settings > API의 URL과 publishable(anon) key 입력
4. Authentication > Sign In / Providers > Email에서 **Confirm email 끄기** (아이디/비밀번호 가입이 바로 되도록)

로그인은 아이디/비밀번호 방식입니다. 아이디는 내부적으로 `아이디@court-rich.app`으로 저장되며, `@`를 넣으면 실제 이메일로 가입할 수도 있습니다.
아이디 가입자는 비밀번호 찾기 메일을 받을 수 없으니, 비밀번호 분실 시 Supabase 대시보드(Authentication > Users)에서 재설정하세요.

환경변수가 없으면 Supabase 없이 브라우저 `localStorage`에만 저장합니다.
로그인하면 처음 한 번, 그 브라우저의 로컬 데이터를 계정으로 올립니다.

## Vercel 배포
1. GitHub에 푸시
2. Vercel > Add New Project > 저장소 Import (Framework: Vite, 자동 인식)
3. Environment Variables에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` 추가 후 Deploy

## 구현 범위
- 경기 등록/수정/삭제/취소, 참가비 N빵 자동 계산
- 홈 대시보드 (내가 가진 코트 / 비어 있는 자리 / 미입금 / 돌려받을 내 돈)
- 일정 목록 (예정/지난 경기), 경기 상세
- 게스트 주소록 (누적 참여·취소·노쇼·미입금 자동 집계, 즐겨찾기, 메모)
- 입금 체크, 참석 상태(대기/확정/취소/노쇼), 호스트 본인 부담금 분리
- 모집글·입금 안내 문구 복사, 월별 통계 (일부 2차 기능 선반영)

## 데이터
Supabase `app_state` 테이블에 사용자별 JSON 한 행으로 저장합니다(미설정 시 `localStorage` `court-rich:v1`). 구조는 기획서의 Court/Match/Guest/Participant를 따르며,
Payment·Expense는 현재 Participant.paid와 Match.rent/extra로 단순화했습니다. 서비스 확장 시 DB로 분리하세요.

## 다음 단계
캘린더 뷰, 경기 복제/반복 일정, 부분 입금·환불 내역(Payment), 대기자→참가자 전환, 게스트 신청 링크.
