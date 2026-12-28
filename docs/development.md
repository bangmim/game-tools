# 개발 문서

README 에서 옮겨 온 개발자용 안내입니다.

<a name="coupon-troubleshooting"></a>

## 문제 해결 과정: 쿠폰 자동 수집에서 검토 후 반영으로

### 문제

도깨비의 세계 공식 포럼 공지에서 쿠폰을 매일 가져오던 GitHub Actions 작업이 2026-10-21부터 매번 실패했습니다.

| 기간 | 실행 결과 |
| --- | --- |
| 2026-10-10 ~ 10-20 | 정기 실행 11회 모두 성공. 자동 수집 커밋 3건으로 쿠폰 6개를 `develop`에 반영 |
| 2026-10-21 ~ 11-01 | 13회 연속 실패 (정기 12회 + 수동 재실행 1회) |

```text
[fatal] locator.waitFor: Timeout 20000ms exceeded.
```

공지 목록 화면(SPA)에서 공지 링크가 20초 안에 나타나지 않아 수집이 시작되지 못했습니다.

### 수집기 구조 (2026-10-10 도입, 10-16 안전 규칙 보강)

- Playwright로 공식 포럼의 공지 목록과 본문만 읽고, 코드 추출은 정규식과 CSS 선택자만 사용 (LLM 미사용)
- 본문 영역(`.board-view__body`) 안에서만 찾아 댓글에 적힌 쿠폰 모양 글자는 제외
- 읽기가 모두 끝난 뒤에만 데이터 파일을 고치고, 하나라도 실패하면 아무것도 쓰지 않음
- 매일 09:00(KST)에 실행해 새 쿠폰이 있으면 `feat(scrape):` 커밋으로 `develop`에만 반영. 운영 배포는 하지 않음

### 원인 분석

2026-10-22에 공식 공지 목록 페이지를 다시 확인했을 때 공지 링크(`a.board__link`) 24개가 정상으로 보였습니다. 수집기가 찾는 선택자는 그대로였으므로, 페이지 구조 변경이 아니라 **GitHub 호스팅 러너에서 실행할 때 목록이 로드되지 않는 문제**로 판단했습니다.

### 시도: 재시도와 실패 로그 추가 (2026-10-22)

- 목록 로딩을 최대 3회까지 다시 시도 (3초, 6초 간격)
- 공식 포럼 주소로 가는 요청의 실패와 HTTP 400 이상 응답을 로그로 남김
- 3회 모두 실패하면 데이터 파일을 수정하지 않는 규칙은 유지

결과는 달라지지 않았습니다. 이후 11회 실행이 모두 세 번을 다 쓰고 같은 자리에서 멈췄습니다.

```text
[retry] 공지 목록 로딩 실패 (1/3) — 3000ms 후 재시도
[retry] 공지 목록 로딩 실패 (2/3) — 6000ms 후 재시도
[fatal] Error: Notice list did not load after 3 attempts: https://forum.kakaogames.com/dokkaebi/postList/?code=notice
  [cause]: locator.waitFor: Timeout 20000ms exceeded.
```

새로 넣은 요청 실패·HTTP 오류 로그는 11회 모두 0건이었습니다. 요청 실패나 오류 응답은 기록되지 않았는데 목록만 나타나지 않은 것이어서, **러너에서 목록이 그려지지 않는 원인은 확정하지 못했습니다.**

### 판단

- 원인을 확정하지 못한 상태에서 재시도를 더 늘리지 않고, 2026-11-02에 수집 워크플로를 수동으로 껐습니다.
- 13회 모두 목록을 읽기 전 단계에서 멈춰 데이터 파일은 바뀌지 않았습니다.
- 쿠폰은 공식 출처를 직접 다시 확인해 반영했습니다. 10-26 신규 쿠폰 1개 추가, 10-29 기존 10개와 동일함을 확인(PLAN.md 기록), 11-05 등록된 전체 게임 재검증(이클립스 공용 쿠폰 5개 추가).
- 이후 「점검과 알림」만 예약 작업에 맡기고, 「반영」은 사람이 하는 방식으로 나눴습니다.

### 결과: 지금 방식

2026-11-24에 만든 Codex 예약 작업(처음엔 Google 색인 점검)에 이후 쿠폰 대조를 더해, 매일 10:00에 배급사 공식 공지와 운영 쿠폰 목록을 대조합니다.

- 신규 쿠폰, 기한·보상 변경, 만료됐는데 사용 가능으로 표시된 경우에만 알림
- 항목마다 「지금 업데이트 / 보류 / 업데이트 불필요」 판정과 공식 링크를 함께 보고
- 예약 작업은 코드 수정·커밋·병합·배포를 하지 않음. 반영은 사람이 공식 출처를 확인한 뒤 진행

워크플로를 끈 뒤 추가한 쿠폰(2026-11-05 이클립스 5개, 11-23 이클립스 4개, 12-01 템빨: 오버기어드 1개, 12-07 쁘띠플래닛 1개, 12-09 쁘띠플래닛 1개)은 모두 자동 수집 커밋이 아니라, 공식 출처 주소와 확인일을 붙인 수동 커밋으로 반영했습니다.

### 배운 점

- 읽기가 모두 끝난 뒤에만 쓰는 규칙이 있어, 중간에 실패해도 반쯤 기록될 걱정 없이 원인을 살필 수 있었습니다.
- 추가한 로그로도 원인이 좁혀지지 않으면, 같은 시도를 반복하기보다 자동화 범위를 줄이는 편이 안전했습니다.

근거: [`scripts/scrape-coupons.ts`](../scripts/scrape-coupons.ts) · [`.github/workflows/scrape-coupons.yml`](../.github/workflows/scrape-coupons.yml) · [`tests/scraper.test.ts`](../tests/scraper.test.ts) · [`PLAN.md`](../PLAN.md) 2026-10-10·10-22·10-26·10-29·11-05 기록 · GitHub Actions `Scrape coupons` 실행 기록


## 프로젝트 구조

```text
app/                       # 페이지, 메타데이터, robots, sitemap
├── [game]/                # 게임 홈 · gacha · coupon · beginner
├── admin/analytics/       # 비공개 운영 대시보드 화면
└── privacy/               # 개인정보처리방침
components/                # 계산기·쿠폰·FAQ 등 공통 UI
data/games/                # 게임, 쿠폰, 초반 체크리스트 데이터
lib/                       # 확률 계산, 쿠폰 상태, 분석·사이트 설정
netlify/functions/         # 운영 대시보드용 서버 함수 (GA4 Data API 등)
scripts/
├── scrape-coupons.ts      # 공식 공지 쿠폰 수집기 (현재 미사용)
└── report-ci-failure.mjs  # 기본 브랜치 CI 실패 이슈 등록
tests/                     # 품질·정적 export·수집기·대시보드 회귀 테스트
.github/workflows/         # CI, CI 실패 이슈, 쿠폰 수집(비활성화)
docs/HANDOFF.md            # 운영·아키텍처 인수인계 문서
```

새 게임은 `data/games/<slug>.ts`에 등록합니다. 공식 쿠폰·확률 공시 등 필요한 근거가 준비될 때까지 `indexable: false`를 유지해 검색 색인과 사이트맵에서 제외합니다.


## 실행 방법

Netlify 운영 빌드와 맞춘 권장 환경은 Node.js 22와 pnpm 10입니다. 현재 사용하지 않는 쿠폰 수집 워크플로는 Node.js 20으로 설정돼 있습니다.

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 엽니다.

### 검증

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm build
pnpm exec tsx --test tests/*.test.ts
```

`tests/export.test.ts`는 운영 주소 기준이므로 빌드 전에 `.env.local`의 `NEXT_PUBLIC_SITE_URL`을 지우거나 `https://gameting.netlify.app`으로 둡니다.

현재 사용하지 않는 쿠폰 수집기를 파일 수정 없이 실행해 보려면 처음 한 번 `pnpm exec playwright install chromium` 으로 브라우저를 설치한 뒤 다음 명령을 사용합니다.

```bash
pnpm exec playwright install chromium   # 처음 한 번
pnpm run scrape:coupons --dry
```

`pnpm build` 결과는 `out/`에 생성됩니다. Netlify는 `main` push를 기준으로 같은 빌드를 실행하고 `out/`을 배포합니다.


## 환경변수

| 변수 | 용도 | 미설정 시 |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | canonical, Open Graph, sitemap의 기준 URL | `https://gameting.netlify.app` 사용 |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | GA4 Measurement ID | GA4 스크립트 비활성화 |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Google Search Console HTML 태그의 `content` 값 | Google 인증 메타 태그 생략 |
| `NEXT_PUBLIC_NAVER_SITE_VERIFICATION` | Naver Search Advisor HTML 태그의 `content` 값 | Naver 인증 메타 태그 생략 |
| `GA4_PROPERTY_ID` | 대시보드가 조회할 GA4 속성의 숫자 ID | 대시보드 API 비활성화 |
| `GA4_LINKTING_PROPERTY_ID` | 대시보드가 조회할 링크팅 웹 GA4 속성 ID | 링크팅 탭만 비활성화 |
| `GA4_SERVICE_ACCOUNT_EMAIL` | GA4 조회용 Google Cloud 서비스 계정 이메일 | 대시보드 API 비활성화 |
| `GA4_SERVICE_ACCOUNT_PRIVATE_KEY` | 서비스 계정 JSON의 개인키 | 대시보드 API 비활성화 |
| `GA4_DASHBOARD_ACCESS_TOKEN` | 개인 대시보드 접근 암호 | 대시보드 API 비활성화 |
| `TIDEPICK_ADMIN_TOKEN` | 대시보드의 물때맛집 운영 현황 패널이 쓰는 관리 API 비밀값. 물때맛집 Worker 의 `ADMIN_TOKEN` 비밀값과 같은 값 | 해당 패널 API가 503 응답 |
| `TIDEPICK_API_URL` | 물때맛집 관리 API 주소(비우면 코드 기본 주소) | 코드의 기본 주소 사용 |

운영 값은 `.env.local`이나 Netlify 환경변수에 저장합니다. `.env.local`과 비밀값은 커밋하지 않습니다. 아래 두 `TIDEPICK_*` 변수는 [`netlify/functions/tidepick-dashboard.ts`](../netlify/functions/tidepick-dashboard.ts)에서 읽으며 `.env.example`에는 아직 없습니다.


## 브랜치와 릴리스

`develop`은 통합·검증 브랜치이고 `main`이 운영 배포 기준입니다. `develop`에 합쳐진 변경도 별도 릴리스로 `main`에 반영된 뒤 운영 사이트에 배포됩니다.

- 작업 브랜치는 `develop`에서 분기하고 이름은 `<type>/<kebab-case>` 형식(`feat`, `fix`, `chore`, `test`, `docs`, `refactor`)을 씁니다.
- `main`에는 직접 커밋하지 않습니다. `develop` → `main` 릴리스는 쌓인 변경 목록을 확인하고 승인한 뒤 `--no-ff` 병합으로 진행해, 릴리스 지점이 롤백 기준으로 남습니다.
- `main` push가 Netlify 빌드·배포를 시작합니다.

세부 규칙은 [CLAUDE.md](../CLAUDE.md)에 있습니다.

### 현재 사용하지 않는 수집 워크플로

`scrape-coupons.yml`(`Scrape coupons`)은 2026-11-02에 수동으로 비활성화했습니다(워크플로 상태 `disabled_manually`). 파일과 수집기 코드는 저장소에 남아 있지만 실행되지 않으며, 쿠폰은 매일 점검 알림을 받은 뒤 직접 확인해 반영합니다. 경위는 [문제 해결 과정](#coupon-troubleshooting)을 참고하세요.

### GitHub 검사와 이슈 추적

`CI`는 PR과 `develop`·`main` push에서 타입 검사, lint, 테스트(`quality`·`scraper`·`ga4-dashboard`)를 실행합니다. PR 실패는 PR 검사 결과로 남기고, GitHub 기본 브랜치의 push CI 실패만 이슈로 등록합니다. 반복 실패는 열린 CI 이슈에 모으며 같은 실행 시도는 중복 기록하지 않습니다. 원인이 다른 실패는 확인 후 이슈를 분리합니다. 실제 실행 로그는 GitHub 링크로 확인하고 비밀값이나 전체 로그는 이슈에 복사하지 않습니다.

CI는 EAS·OTA·스토어 제출·네이티브 빌드·운영 배포를 실행하지 않습니다. AI 리뷰 연결과 필수 검사 브랜치 보호는 별도 설정입니다. CI 실패 이슈 workflow는 기본 브랜치(`develop`)에서 활성화돼 있습니다.

정적 export 결과를 읽는 `tests/export.test.ts`는 빌드 승인이 필요한 별도 검증으로 남기고 이 CI에는 포함하지 않습니다.

`main`에는 `.github/branch-protection.json`과 같은 보호 설정(`verify` 검사 필수, PR 필수, 관리자 포함)이 적용돼 있습니다. 파일을 바꿔도 자동 반영되지는 않습니다. `develop` 보호는 기존 자동 push 여부를 따로 확인해야 하며, 쿠폰 수집처럼 직접 반영하는 자동화가 있는 브랜치에는 이 PR 필수 규칙을 그대로 적용하지 않습니다.


## 운영 가이드

### 개인용 GA4 대시보드 설정

운영 배포 후 `/admin/analytics/`에서 게임팅·링크팅을 전환하며 최근 7일·28일 활성 사용자, 세션, 조회수, 참여율과 실시간 사용자, 인기 페이지, 유입 경로를 확인할 수 있고, 물때맛집 탭에서는 앱 서버 관리 API 의 사용 통계와 새 문의를 확인·처리합니다. 게임팅 탭은 쿠폰 복사·공식 입력 페이지 이동·계산기 사용 횟수와 게임별 쿠폰 점검 상태를, 링크팅 탭은 퍼즐 시작·완료, 공유, Play 스토어 이동을 최근 28일 기준으로 표시합니다. Google·Naver 등 `Organic Search`는 별도 집계해 검색 세션이 0인 상태와 단순 미표시를 구분합니다. 이 경로는 검색 색인과 사이트 자체 GA 페이지뷰 수집에서 제외됩니다.

1. Google Cloud 프로젝트에서 **Google Analytics Data API**를 사용 설정합니다.
2. 조회 전용 서비스 계정을 만들고 JSON 키를 한 번 발급합니다.
3. 게임팅과 링크팅 GA4의 `관리 > 속성 액세스 관리`에서 같은 서비스 계정 이메일을 각각 **뷰어**로 추가합니다.
4. 환경변수 표의 `GA4_*` 서버 전용 변수 5개를 Netlify 환경변수에 등록합니다. 링크팅 속성 ID는 `558624156`입니다. 개인키는 저장소나 `NEXT_PUBLIC_` 변수에 넣지 않습니다.
5. 로컬에서 Netlify Function까지 확인할 때는 Netlify CLI의 `netlify dev`를 사용합니다. 일반 `pnpm dev`에서는 정적 화면만 확인할 수 있습니다.

접근 암호는 브라우저의 `sessionStorage`에만 저장되어 탭 세션이 끝나면 사라집니다. 서비스 계정 이메일·개인키와 GA4 속성 ID는 Netlify Function 안에서만 사용됩니다.

### 운영자 접속 제외

배포나 콘텐츠 확인에 쓰는 각 브라우저에서 사이트 주소 뒤에 `?internal=1`을 한 번 붙여 엽니다. 예: `https://gameting.netlify.app/?internal=1`. 해당 브라우저에 표식이 저장되고 이후 GA4 수집에서 제외됩니다. 하단의 **측정 다시 켜기**를 누르면 즉시 해제됩니다. 브라우저·프로필별 저장이므로 다른 노트북이나 휴대폰에서는 한 번씩 설정합니다.

### 검색엔진 등록

사이트는 canonical, `robots.txt`, `sitemap.xml`을 기본 제공합니다. Google Search Console과 Naver Search Advisor에서 HTML 태그 인증법을 선택한 뒤 발급된 `content` 값만 공개 환경변수에 등록합니다. 배포가 끝나면 각 도구에 `https://gameting.netlify.app/sitemap.xml`을 제출합니다. 메타 태그는 소유권 확인만 돕고 검색 노출을 보장하지는 않습니다.


## 분석과 개인정보

운영 사이트는 GA4로 페이지 조회, 유입 경로, 접속 환경을 집계합니다. 계산기에 입력한 확률·횟수·비용은 브라우저 안에서만 계산되며 GA4로 보내지 않습니다. 회원가입과 로그인 기능도 없습니다.

세부 내용은 운영 사이트의 [개인정보처리방침](https://gameting.netlify.app/privacy/)에서 확인할 수 있습니다. AdSense는 아직 도입 전이며, 도입 시 개인정보 및 광고 동의 안내를 함께 갱신합니다.


## 남은 작업

- 템빨: 오버기어드의 공식 쿠폰 입력·확률 공시 확인
- 다음 지원 게임 선정과 공식 근거 기반 데이터 추가
- GA4 내부 트래픽 필터는 사용자 결정에 따라 보류
- 유입과 콘텐츠가 충분해진 뒤 AdSense 신청 여부 판단


## 관련 문서

| Document | Description |
| --- | --- |
| [PLAN.md](../PLAN.md) | 승인 범위, 결정 사항, 남은 작업 |
| [CLAUDE.md](../CLAUDE.md) | 브랜치·릴리스·콘텐츠 수집 규칙 |
| [docs/HANDOFF.md](HANDOFF.md) | 운영과 아키텍처 인수인계 |
| [.env.example](../.env.example) | 로컬 환경변수 예시 |
| [.github/workflows/scrape-coupons.yml](../.github/workflows/scrape-coupons.yml) | 쿠폰 수집 워크플로 (2026-11-02 비활성화) |


## 문의

잘못된 쿠폰 정보, 공식 출처 정정, 저작권·상표 관련 삭제 요청은 [akiyun10@gmail.com](mailto:akiyun10@gmail.com)으로 보내주세요.
## 프로젝트 정보

| 항목 | 내용 |
| --- | --- |
| 형태 | 개인 프로젝트 |
| 기간 | 2026.10 ~ (운영 중) |
| 담당 | 기획·설계·개발·배포·운영 |
| 프론트엔드 | Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4 |
| 배포 | Netlify 정적 호스팅 (`output: "export"`) |
| 자동화 | GitHub Actions (CI·CI 실패 이슈), Codex 예약 작업 (쿠폰 점검 알림) |
| 운영 주소 | [gameting.netlify.app](https://gameting.netlify.app) |


## 담당 역할

- 게임 레지스트리(`data/games/`) 기반 정적 페이지 구조 설계와 구현
- 독립 시행·천장·목표 확률 비용을 계산하는 뽑기 계산 로직 구현
- 공식 공지만 읽는 Playwright 쿠폰 수집기와 실패 시 기록 중단 규칙 구현 (현재 미사용)
- 수집 실패 원인 분석 뒤 「매일 점검 알림 → 직접 확인 후 반영」 운영 방식으로 전환
- GitHub Actions CI와 CI 실패 이슈 자동화 구성
- `develop` → `main` 릴리스와 Netlify 배포 운영
- canonical·sitemap·robots·JSON-LD·Open Graph 이미지 등 검색 노출 구성
- GA4 측정과 Netlify Functions 기반 비공개 운영 대시보드 구현
- 보안 헤더(CSP·HSTS 등)와 운영자 접속 제외 기능 적용


