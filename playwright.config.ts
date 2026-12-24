import { defineConfig, devices } from '@playwright/test';

const base = process.env.BASE_PATH || '/';
// E2E_URL을 주면 이미 배포된 사이트를 검사한다. 예) E2E_URL=https://insuweave.co.kr/
const live = process.env.E2E_URL;
const port = Number(process.env.PORT || 4331);

// 미리 만든 dist/를 그대로 띄워 검사한다. 먼저 npm run build를 실행한다.
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  // GitHub에서는 실패한 검사 이름과 이유를 실행 화면에 바로 표시한다.
  reporter: [['list'], ['html', { open: 'never' }], ...(process.env.CI ? [['github'] as const] : [])],
  use: { baseURL: live || `http://localhost:${port}${base}`, locale: 'ko-KR', timezoneId: 'Asia/Seoul', serviceWorkers: 'block', trace: 'on-first-retry' },
  webServer: live ? undefined : { command: `npx astro preview --ignore-lock --port ${port}`, url: `http://localhost:${port}${base}`, reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] } },
    { name: 'android', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] } },
    { name: 'iphone', use: { ...devices['iPhone 14'], viewport: { width: 390, height: 844 } } },
  ],
});
