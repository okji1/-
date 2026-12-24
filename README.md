# 인슈위브 도구

생활 계산기와 온라인 도구 50개를 모은 정적 웹사이트입니다. 계산과 파일 처리는 모두 브라우저 안에서 하며 서버가 없습니다.

## 실행

Node.js 22.12 이상이 필요합니다.

```sh
npm ci
npm run dev        # http://localhost:4321
```

| 명령 | 하는 일 |
| --- | --- |
| `npm run check` | 타입 검사 |
| `npm test` | 계산 함수 단위 테스트 (인수 조건 30개 포함) |
| `npm run build` | `dist/`에 정적 파일 생성 |
| `npm run preview` | 빌드 결과 확인 |
| `npm run test:e2e` | 데스크톱 Chrome, Android 크기 Chrome, iPhone 크기 WebKit 화면 테스트 |

화면 테스트는 빌드한 `dist/`를 검사합니다. 처음 한 번은 `npx playwright install chromium webkit`이 필요하고, 검색 노출 검사까지 하려면 `PUBLIC_INDEXABLE=true`로 빌드하고 테스트합니다.

## 배포

`main`에 올리면 `.github/workflows/site.yml`이 검사한 뒤 GitHub Pages로 배포합니다. 저장소 **Settings > Pages > Source**를 **GitHub Actions**로 바꿔야 배포가 시작됩니다. 비공개 저장소의 Pages는 유료 요금제에서만 쓸 수 있습니다.

`dist/`는 일반 정적 파일이라 다른 정적 호스팅에도 그대로 올릴 수 있습니다.

### 설정

로컬에서는 환경 변수로, GitHub에서는 **Settings > Secrets and variables > Actions > Variables**에 같은 이름으로 넣습니다. 전체 목록은 `.env.example`에 있습니다.

| 이름 | 설명 |
| --- | --- |
| `SITE_URL`, `BASE_PATH` | 배포 주소. Pages 기본값은 `https://okji1.github.io`, `/-/` |
| `PUBLIC_INDEXABLE` | `true`일 때만 검색 노출. 기본은 모든 페이지가 `noindex` |
| `PUBLIC_OPERATOR_NAME`, `PUBLIC_CONTACT_EMAIL` | 소개, 개인정보처리방침, 약관에 표시할 운영자 정보 |
| `PUBLIC_ADS_ENABLED`, `PUBLIC_ADSENSE_CLIENT`, `PUBLIC_ADSENSE_SLOT`, `ADS_TXT` | 광고. 네 값을 모두 승인된 계정의 값으로 채운 뒤 켠다 |
| `PUBLIC_ADS_POSITION` | 광고 위치 `after-related` 또는 `after-faq` |
| `PUBLIC_ANALYTICS_ENDPOINT` | 익명 이벤트를 받을 HTTPS 주소 |

## 구조

```
src/data/       도구 목록(catalog.json), 공개 목록(manifest.ts), 분류
src/tools/<id>/ calculate.ts 계산, calculate.test.ts 테스트, Panel.tsx 화면
src/content/    도구별 설명과 FAQ
src/lib/        시간, 정확한 유리수 계산, 이미지, QR, 저장소 같은 공통 기능
src/components/ 입력 틀(FormTool), 결과(Result), 이미지 틀(ImageTool), 검색
tests/          인수 테스트와 화면 테스트
```

도구를 더하려면 `catalog.json` 항목, `src/tools/<id>/` 세 파일, `src/content/tools/<id>.md`를 만들고 `manifest.ts`와 `ToolPanel.astro`에 등록합니다.

## 결정한 것

- 금액과 비율은 부동소수점 대신 `BigInt` 유리수로 계산하고 마지막에 한 번 반올림합니다.
- 입력값은 저장하거나 보내지 않습니다. `localStorage`에는 즐겨찾기, 최근 도구 ID, 화면 테마, 동의 여부만 남습니다.
- 광고와 측정은 기본으로 꺼져 있고, 켜도 방문자가 동의한 뒤에만 불러옵니다.
- 텍스트, 이미지, QR처럼 민감한 내용을 다루는 도구에는 광고와 측정 코드를 넣지 않습니다.
- 인수 조건 30개의 기대값은 기획 문서와 충돌하지 않아 그대로 사용했습니다.

## 남은 일

- 운영자 이름과 연락처를 넣고 개인정보처리방침과 약관을 검토하기
- 실제 iPhone Safari와 Android 기기에서 확인하기 (자동 테스트는 기기 크기의 WebKit과 Chromium)
- 공개 뒤 실제 사용자의 Core Web Vitals 확인하기
- `PUBLIC_INDEXABLE=true`로 바꾼 뒤 Search Console과 네이버 서치어드바이저에 사이트맵 제출하기
- 광고 계정 승인, 동의 관리 요건 확인
