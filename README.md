# 코트부자 (CourtRich)

> 코트는 부자, 관리는 스마트하게

테니스 호스트를 위한 코트 예약 일정·게스트·참가비·정산 관리 앱입니다. 호스트 혼자 쓰는 앱이라 게스트는 로그인하지 않습니다.

배포: https://court-rich.vercel.app

## 기술 스택

- **화면**: React 18 + TypeScript (strict), Vite 5
- **스타일**: Tailwind CSS v4 (BI 색·폰트를 테마 토큰으로), 픽셀 폰트 Galmuri + Pretendard
- **데이터 · 로그인**: Supabase (Postgres + Auth, RLS), 미설정 시 브라우저 localStorage
- **주소 검색**: 카카오(다음) 우편번호 서비스 (키 불필요)
- **배포**: Vercel, 홈 화면에 추가(PWA) 지원
- **코드 품질**: ESLint (TypeScript 타입 검사 규칙, React Hooks) + Prettier (Tailwind 클래스 자동 정렬)

## 실행

Node 20 이상이 필요합니다 (`.nvmrc` 기준 24, `nvm use 24`). Tailwind CSS v4가 Node 20부터 동작합니다.

```bash
npm install
npm run dev
npm run typecheck   # TypeScript 타입 검사 (build 시에도 실행됨)
npm run lint        # ESLint 검사 (lint:fix 로 자동 수정)
npm run format      # Prettier로 코드 모양 정리 (format:check 는 검사만)
npm run check       # 타입 + 린트 + 포맷 검사 한 번에 (커밋 전에)
npm run build       # 배포용 빌드 (dist/)
```

VS Code에서 열면 추천 확장(ESLint, Prettier, Tailwind CSS IntelliSense) 설치 안내가 뜹니다. 설치하면 저장할 때 자동으로 정리되고 클래스 자동완성이 됩니다.

## Supabase 연동

1. [supabase.com](https://supabase.com)에서 프로젝트 생성
2. SQL Editor에서 차례로 실행
   - [`supabase/schema.sql`](supabase/schema.sql): 사용자별 데이터 저장 테이블
   - [`supabase/courts.sql`](supabase/courts.sql): 공용 코트장 목록 테이블과 기본 코트장 (여러 번 실행해도 안전)
3. `.env.example`을 `.env.local`로 복사하고 Project Settings > API의 URL과 publishable(anon) key 입력
4. Authentication > Sign In / Providers > Email에서 **Confirm email 끄기** (아이디/비밀번호 가입이 바로 되도록)

로그인은 아이디/비밀번호 방식입니다. 아이디는 내부적으로 `아이디@court-rich.app`으로 저장되며, `@`를 넣으면 실제 이메일로 가입할 수도 있습니다.
아이디 가입자는 비밀번호 찾기 메일을 받을 수 없으니, 비밀번호 분실 시 Supabase 대시보드(Authentication > Users)에서 재설정하세요.

환경변수가 없으면 Supabase 없이 브라우저 `localStorage`에만 저장합니다 (공용 코트장 목록과 계정 메뉴는 로그인 모드에서만 보입니다).
로그인하면 처음 한 번, 그 브라우저의 로컬 데이터를 계정으로 올립니다.

## Vercel 배포

1. GitHub에 푸시
2. Vercel > Add New Project > 저장소 Import (Framework: Vite, 자동 인식)
3. Environment Variables에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` 추가 후 Deploy

## 홈 화면에 추가 (PWA)

아이폰 사파리에서 공유 → 홈 화면에 추가를 누르면 코트부자 아이콘으로 앱처럼 열립니다.
아이콘과 이름은 [`public/manifest.webmanifest`](public/manifest.webmanifest)와 `public/icons/`에 있습니다.
앱 모드에서는 화면 왼쪽 끝에서 오른쪽으로 밀면 뒤로 갑니다.

## 주요 기능

- **홈**: 마스코트(예정 코트가 있으면 코트부자, 없으면 코트거지), 요약 카드. 미입금·돌려받을 돈 카드를 누르면 정산으로 이동
- **경기 등록·수정**: 시작 시각 + 이용 시간 칩, 코트장 칩(누르면 주소까지 채움), 실제 주소 검색(카카오 우편번호), 금액 +1만/+5천/+1천 버튼, 대관료 필수(무료 체크), 경기 종류 칩, 모집 인원 스테퍼, 참가비 N빵 자동 계산
- **코트장 관리**: 공용 코트장 목록 + 내가 등록한 코트장. 순서 바꾸기, 추가, 삭제, 공용 코트장은 내 목록에서만 숨기기
- **경기 상세**: 비용 요약(미수금 카드에 미납자 이름), 게스트별 입금 표시(울상 → 웃는 동전), 대기 | 확정 스위치, 미납자 먼저 정렬, 단톡방용 입금 안내 한 번에 복사, 모집글 복사, 캘린더 저장(.ics · 구글 캘린더, 저장 이름 수정 가능), 지도 링크
- **게스트**: 주소록, 누적 참여·미입금 집계, 즐겨찾기, 메모
- **정산**: 입금 계좌, 이번 달 통계, 돌려받을 돈 목록
- 브라우저 뒤로가기·스와이프로 화면 이동, 맨 위로 버튼, 아이폰 안전 영역 대응

## 데이터

- 내 데이터: Supabase `app_state` 테이블에 사용자별 JSON 한 행으로 저장합니다 (미설정 시 `localStorage` `court-rich:v1`). 다른 사용자는 볼 수 없습니다 (RLS).
- 공용 코트장: `courts` 테이블. 로그인한 사용자는 모두 볼 수 있고, 수정·삭제는 등록한 본인만 할 수 있습니다.
- Payment·Expense는 현재 Participant.paid/paidAt과 Match.rent/extra로 단순화했습니다. 서비스 확장 시 DB로 분리하세요.

## 디자인 · 브랜드

[`docs/court-rich-bi-guidelines.md`](docs/court-rich-bi-guidelines.md)에 서비스명, 컬러, 로고·마스코트 사용 규칙이 있습니다.
스타일은 **Tailwind CSS v4**입니다. 색·폰트·그림자 토큰은 [`src/styles.css`](src/styles.css)의 `@theme`에 가이드라인 색 그대로 정의해 두었습니다.

- 간격 1단위 = 1px: `p-10` = 10px, `gap-6` = 6px (픽셀 아트라 숫자가 곧 픽셀)
- 글자 크기도 px 그대로: `text-11`, `text-13`, `text-17`
- 색은 BI 팔레트만: `bg-ball`, `bg-lav`, `text-ink`, `text-mute`, `text-red` … (Tailwind 기본 색은 꺼 둠)
- 픽셀 테두리는 그림자로: `shadow-edge`(진한), `shadow-edge-soft`(연한), `shadow-card`(카드)
- 제목·숫자·버튼 글꼴은 `font-pixel`(Galmuri)
- 자주 쓰는 클래스 묶음(카드, 작은 버튼, 주 버튼 등)은 [`src/lib/ui.ts`](src/lib/ui.ts), 조건부 클래스는 `cn()`
- 입력칸·라벨·섹션 제목(h3) 같은 기본 요소 스타일은 `styles.css`의 `@layer base`에 있습니다.

## 폴더 구조

```text
src/
├── App.tsx            앱 뼈대: 로그인 확인 → 헤더 · 현재 화면 · 하단 탭
├── main.tsx           진입점
├── styles.css         Tailwind 테마 (BI 색·폰트·픽셀 테두리) + 기본 요소 스타일
├── pages/             탭별 화면
│   ├── Login.tsx        로그인 · 회원가입
│   ├── Home.tsx         홈 (마스코트, 요약, 다가오는 코트)
│   ├── Schedule.tsx     일정 (예정 · 지난 경기)
│   ├── MatchForm.tsx    경기 등록 · 수정
│   ├── MatchDetail.tsx  경기 상세 (입금 확인, 경기 관리)
│   ├── Guests.tsx       게스트
│   └── Settle.tsx       정산
├── components/        여러 화면에서 같이 쓰는 부품
│   ├── Brand · Account · ToTop       헤더 로고, 내 계정 메뉴, 맨 위로 버튼
│   ├── Stat · MatchCard · Money      숫자 카드, 경기 카드, 금액 입력
│   ├── CourtManager · PostcodeModal  코트장 관리, 주소 검색 (+ 주소 입력칸)
│   ├── Modal · Layout                아래에서 올라오는 시트, 화면 틀(헤더 · 본문)
│   └── Pixel                         픽셀 아이콘
├── hooks/useHistoryView.ts   화면 이동을 브라우저 기록에 남겨 뒤로가기 · 스와이프 지원
├── lib/               데이터와 계산
│   ├── store.ts         로그인 · 저장 (Supabase, 없으면 브라우저 저장)
│   ├── types.ts         데이터 모양
│   ├── utils.ts         금액 · 날짜 계산, 문구, 캘린더
│   ├── defaults.ts      새 경기 · 게스트 기본값, 선택지
│   ├── maps.ts          카카오맵 · 네이버지도 링크
│   ├── ui.ts            공통 Tailwind 클래스 묶음, cn()
│   └── supabase.ts      Supabase 연결
└── assets/brand/      BI 에셋 원본 (web/ 은 화면용 축소본)

public/                파비콘·PWA 아이콘, manifest, 공유 썸네일
supabase/              테이블 SQL
docs/                  BI 가이드라인
.vscode/               추천 확장, 저장 시 자동 정리 설정
```

## 다음 단계

캘린더 뷰, 입금내역 연동, 경기 복제/반복 일정, 부분 입금·환불 내역(Payment), 대기자→참가자 전환, 게스트 신청 링크, 경기 전날 알림.
