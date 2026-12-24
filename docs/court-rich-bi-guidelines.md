# 코트부자 BI 가이드라인

> CourtRich · v1.0

## 브랜드 아이덴티티

- 서비스명: **코트부자**
- 영문 브랜드명: **CourtRich**
- 프로젝트명 및 저장소명: `court-rich`
- 슬로건: **코트는 부자, 관리는 스마트하게**
- 서브 카피: 코트는 부자, 통장은 거지.
- 서비스 정체성: 테니스 호스트를 위한 코트 예약 일정, 게스트, 참가비 및 정산 관리.
- 디자인 키워드: 아기자기함, 키치, 레트로 픽셀아트, 명확한 가독성.
- 톤앤매너: 캐릭터와 문구는 장난스럽게, 실제 정보와 정산은 명확하게.

## 에셋 구성

| 파일명 | 용도 |
|---|---|
| `court-rich-symbol.png` | 투명 배경의 왕관·선글라스 테니스공 심볼 |
| `court-rich-logo.png` | 심볼과 한글 로고타입을 결합한 가로형 시그니처 |
| `court-rich-icon.png` | 연보라색 배경의 정사각형 앱 아이콘 |
| `court-rich-logotype.png` | 한글 로고타입 단독 |
| `court-rich-mascot-rich.png` | 코트부자 상태용 라켓을 든 캐릭터 |
| `court-rich-mascot-poor.png` | 코트거지 상태용 빈 지갑을 든 캐릭터 |
| `court-rich-og.png` | 소셜 공유 썸네일 (1200 × 630) |

## 컬러 시스템

아래 색상은 승인된 시각 방향을 기반으로 제안한 디자인 토큰이며, PNG 원본에는 미세한 색상 차이가 있을 수 있다.

| 역할 | Hex | 설명 |
|---|---|---|
| Primary | `#D9EE79` | 테니스 라임, 핵심 액션 |
| Lavender | `#E5DDF9` | 앱 아이콘 배경, 포인트 패널 |
| Background | `#FAF8EF` | 따뜻한 크림 배경 |
| Foreground | `#49465F` | 로고 글자, 주요 텍스트 |
| Border | `#504B63` | 도트 테두리 |
| Crown | `#F6D680` | 왕관 포인트 |
| Sky | `#D6EAF9` | 일정/보유 코트 정보 패널 |
| Mint | `#C9EFD9` | 모집 정보 패널 |
| Peach | `#FFE6CE` | 입금 확인 정보 패널 |
| Pink | `#FAD7E4` | 미수금 정보 패널 |
| Danger text | `#B84E46` | 미입금 등 주의 정보 (가독성 확인 후 적용) |

### Tailwind CSS v4 토큰 예시

```css
@theme {
  --color-brand-primary: #D9EE79;
  --color-brand-lavender: #E5DDF9;
  --color-brand-background: #FAF8EF;
  --color-brand-foreground: #49465F;
  --color-brand-border: #504B63;
  --color-brand-crown: #F6D680;
  --color-brand-sky: #D6EAF9;
  --color-brand-mint: #C9EFD9;
  --color-brand-peach: #FFE6CE;
  --color-brand-pink: #FAD7E4;
  --color-brand-danger: #B84E46;
}
```

## 타이포그래피

- 로고타입은 커스텀 픽셀 레터링 PNG를 그대로 사용한다.
- 제목: 기존 앱의 픽셀 스타일 한글 폰트.
- 본문, 게스트명, 시간과 금액: 작은 화면에서도 읽기 쉬운 한글 폰트.
- 픽셀 폰트는 모든 본문에 무리하게 적용하지 않는다.

## 로고 사용 규칙

- 밝은 크림색 또는 흰색 배경에서는 가로형 시그니처 사용.
- 파비콘 및 PWA 홈 화면에는 정사각형 앱 아이콘 사용.
- 심볼 단독은 작은 배지 또는 브랜드 표시용으로 사용.
- 로고 주변에 최소 심볼 너비의 1/4 이상 여백 유지.
- 로고의 가로세로 비율 유지. CSS에서는 `object-fit: contain` 권장.
- 임의 회전, 늘리기, 색상 변경 또는 과도한 그림자 금지.
- 작은 크기에서는 장식보다 가독성을 우선하며 실제 브라우저에서 확인.
- PWA 배포 시 앱 아이콘 원본에서 192×192 및 512×512 별도 규격을 생성하고 manifest에 등록한다.

## 마스코트의 상태

### 코트부자
- 예약한 코트가 있는 상태.
- 선글라스와 왕관을 착용하고 라켓을 든 여유로운 테니스공.
- 예시 문구: 오늘도 코트가 넘치네요, 코트부자님!

### 코트거지
- 현재 이후의 취소되지 않은 호스트 경기 일정이 없는 상태.
- 왕관과 선글라스를 벗고 빈 지갑을 든 테니스공.
- 예시 문구: 이런… 코트거지네요! 코트 재산을 늘려볼까요?
- 예정 일정이 0건이어도 과거 경기 및 미정산 내역은 계속 접근할 수 있어야 한다.

## 파일 배치 권장

```text
src/assets/brand/
├── court-rich-symbol.png
├── court-rich-logo.png
├── court-rich-icon.png
├── court-rich-logotype.png
├── court-rich-mascot-rich.png
└── court-rich-mascot-poor.png

public/
└── court-rich-og.png

docs/
└── court-rich-bi-guidelines.md
```

## Open Graph

```html
<meta property="og:title" content="코트부자" />
<meta property="og:description" content="코트는 부자, 관리는 스마트하게" />
<meta property="og:image" content="https://YOUR_DOMAIN/court-rich-og.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
```

실제 배포 후 YOUR_DOMAIN을 배포 도메인으로 변경한다.

> PNG 기반 에셋 세트이며, 벡터 원본 및 폰트 라이선스는 별도로 포함하지 않았다. 사용 전 작은 크기의 가독성과 실제 레이아웃을 검토한다.

## 앱 적용 메모

- `src/assets/brand/web/`: 앱 화면용으로 줄인 사본 (헤더 로고, 홈 마스코트). 원본은 상위 폴더에 그대로 둔다.
- `public/icons/`: 심볼을 연보라 정사각형 위에 올려 만든 PWA·파비콘 아이콘 (192, 512, maskable 512, apple-touch 180, favicon 64). iOS는 투명 영역을 검게 칠하므로 배경을 꽉 채웠다.
- 아이콘을 다시 만들 때는 심볼 원본에서 같은 방식으로 생성한다.
