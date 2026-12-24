# 인슈위브 도구

생활 계산기와 온라인 도구 55개와 가이드를 모은 정적 웹사이트입니다. 계산과 파일 처리는 모두 브라우저 안에서 하며 서버가 없습니다.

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

운영 주소는 https://insuweave.co.kr 이고, 서버의 Caddy가 정적 파일을 그대로 내보냅니다. DB나 앱 서버는 없습니다.

`main`에 푸시하면 GitHub Actions가 타입 검사, 단위 테스트, 브라우저 테스트를 돌리고 모두 통과하면 서버에 배포합니다. 저장소 **Settings > Secrets and variables > Actions**에 배포 전용 키를 `DEPLOY_SSH_KEY`로 등록해야 합니다. 이 키로는 서버에서 `receive.sh`만 실행할 수 있습니다.

직접 배포하거나 되돌릴 때는 `.env.deploy.example`을 `.env.deploy`로 복사해 채운 뒤 실행합니다.

| 명령 | 하는 일 |
| --- | --- |
| `npm run deploy` | 검사, 빌드, 올리기, 전환, 확인 |
| `npm run rollback` | 바로 전 버전으로 되돌리기 |

되돌린 뒤 `main`에 다시 푸시하면 새 버전이 배포되니, 문제를 고치거나 해당 커밋을 되돌린 다음 푸시하세요.

서버에는 최근 3개 버전만 `~/insuweave/site/releases/`에 남고 `current` 링크가 현재 버전을 가리킵니다. 지금 운영 중인 버전은 `/version.txt`에서 볼 수 있습니다. `server/`의 `Caddyfile`, `compose.yaml`, `receive.sh`는 서버 `~/insuweave/`의 파일과 같은 내용이며, 바꾸면 서버에 직접 복사해야 합니다.

### 설정

자동 배포는 같은 화면의 **Variables**, 직접 배포는 `.env.deploy`에서 값을 읽습니다. 두 곳의 값을 같게 맞춰 주세요. 전체 목록은 `.env.example`에 있습니다.

| 이름 | 설명 |
| --- | --- |
| `SITE_URL`, `BASE_PATH` | 배포 주소와 하위 경로 |
| `PUBLIC_INDEXABLE` | `true`일 때만 검색 노출. 기본은 모든 페이지가 `noindex` |
| `PUBLIC_OPERATOR_NAME`, `PUBLIC_CONTACT_EMAIL` | 소개, 개인정보처리방침, 약관에 표시할 운영자 정보 |
| `PUBLIC_ADS_ENABLED`, `PUBLIC_ADSENSE_CLIENT`, `PUBLIC_ADSENSE_SLOT`, `ADS_TXT` | 광고. 네 값을 모두 승인된 계정의 값으로 채운 뒤 켠다 |
| `PUBLIC_ADS_POSITION` | 광고 위치 `after-related` 또는 `after-faq` |
| `PUBLIC_ANALYTICS_ENDPOINT` | 익명 이벤트를 받을 HTTPS 주소 |

## 구조

```
src/data/       도구 목록(catalog.json), 공개 목록(manifest.ts), 분류
src/tools/<id>/ calculate.ts 계산, calculate.test.ts 테스트, Panel.tsx 화면
src/content/    도구별 설명과 FAQ(tools), 가이드 글(guides)
src/lib/        시간, 정확한 유리수 계산, 이미지, QR, 저장소 같은 공통 기능
src/components/ 입력 틀(FormTool), 결과(Result), 이미지 틀(ImageTool), 검색
tests/          인수 테스트와 화면 테스트
```

도구를 더하려면 `catalog.json` 항목, `src/tools/<id>/` 세 파일, `src/content/tools/<id>.md`를 만들고 `manifest.ts`와 `ToolPanel.astro`에 등록합니다.

가이드는 `src/content/guides/`에 마크다운 파일 하나를 더하면 목록, 사이트맵, 관련 도구 화면에 함께 나타납니다.

## 해마다 할 일

급여 도구의 기준은 두 파일에만 있습니다. 새 값이 고시되면 고치고 `RATES_CHECKED` 날짜를 바꿔 주세요.

| 때 | 고칠 곳 |
| --- | --- |
| 8월(최저임금), 11~12월(보험료율) | `src/data/pay-rates.ts`의 `RATES`에 새해 한 줄 추가 |
| 6~7월 | 같은 파일의 `PENSION_BASE` (국민연금 기준소득월액 상·하한) |
| 2~3월 | `src/data/withholding-2026.ts` (근로소득 간이세액표가 개정된 경우) |

2027년 고용보험료율은 1.0% 인상안이 공포되면 `employment`를 `10_000`으로 바꾸고 도구와 가이드의 안내 문구를 고칩니다.

## 결정한 것

- 기획서의 도구 50개는 그대로 두고, 급여·근로 도구 6개를 4단계로 더했습니다. 외부 요율을 줄이자는 원칙의 예외라서 기준값을 한곳에 모았습니다.
- 퍼가기 화면(`?embed=1`)에서는 기록, 광고, 측정을 모두 끕니다. 민감한 도구는 지원하지 않으며, 제외 목록은 `src/lib/site.ts`와 `server/Caddyfile`이 같아야 합니다(테스트로 확인).
- 서비스 워커는 열어 본 화면만 저장하고, 연결되어 있으면 늘 새 버전을 먼저 받습니다.

- 금액과 비율은 부동소수점 대신 `BigInt` 유리수로 계산하고 마지막에 한 번 반올림합니다.
- 입력값은 저장하거나 보내지 않습니다. `localStorage`에는 즐겨찾기, 최근 도구 ID, 화면 테마, 동의 여부만 남습니다.
- 광고와 측정은 기본으로 꺼져 있고, 켜도 방문자가 동의한 뒤에만 불러옵니다.
- 텍스트, 이미지, QR처럼 민감한 내용을 다루는 도구에는 광고와 측정 코드를 넣지 않습니다.
- 인수 조건 30개의 기대값은 기획 문서와 충돌하지 않아 그대로 사용했습니다.

## 남은 일

- 운영자 이름과 연락처를 넣고 개인정보처리방침과 약관을 검토하기
- 실제 iPhone Safari와 Android 기기에서 확인하기 (자동 테스트는 기기 크기의 WebKit과 Chromium)
- 공개 뒤 실제 사용자의 Core Web Vitals 확인하기
- Search Console과 네이버 서치어드바이저에 사이트맵 제출하기
- 광고 계정 승인, 동의 관리 요건 확인
