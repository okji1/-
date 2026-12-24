import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test } from '@playwright/test';

const value = (page: import('@playwright/test').Page) => page.getByTestId('value');

test('주간 근무표의 합계를 주휴수당 계산기로 넘긴다', async ({ page }) => {
  await page.goto('./time/weekly/');
  const next = page.getByRole('button', { name: '주휴수당 계산하기' });
  await expect(next).toHaveCount(0);
  await page.getByRole('button', { name: '예시 불러오기' }).click();
  await expect(value(page)).toContainText('39시간 30분');
  await next.click();
  await expect(page).toHaveURL(/\/pay\/weekly-allowance\/$/);
  await expect(page.locator('[name="hours"]')).toHaveValue('39.5');
  await page.locator('[name="wage"]').fill('10320');
  await expect(value(page)).toHaveText('81,528원');
  await page.reload();
  await expect(page.locator('[name="hours"]')).toHaveValue('');
});

test('적용 연도는 오늘을 따라 바뀌고, 최저임금보다 낮으면 알린다', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-31T14:59:00Z'));
  await page.goto('./pay/weekly-allowance/');
  await expect(page.getByRole('radio', { name: '2026년' })).toBeChecked();
  await page.clock.setFixedTime(new Date('2026-12-31T15:00:00Z'));
  await page.reload();
  await expect(page.getByRole('radio', { name: '2027년' })).toBeChecked();
  await page.locator('[name="wage"]').fill('10320');
  await page.locator('[name="hours"]').fill('14');
  await expect(value(page)).toHaveText('0원');
  await expect(page.locator('.result')).toContainText('최저임금 10,700원보다 낮은');
  await expect(page.locator('.result')).toContainText('15시간보다 짧으면');
});

test('실수령액: 연도를 바꾸면 다시 계산하고 모순된 가족 수를 막는다', async ({ page }) => {
  await page.goto('./pay/net-salary/');
  await page.getByRole('button', { name: '예시 불러오기' }).click();
  await expect(value(page)).toHaveText('2,665,440원');
  await page.getByRole('radio', { name: '2027년' }).check();
  await expect(value(page)).toHaveText('2,657,670원');
  await expect(page.locator('.result')).toContainText('확정되기 전');
  await expect(page.locator('[name="children"]')).toBeHidden();
  await page.locator('.more summary').click();
  await page.locator('[name="children"]').fill('1');
  await expect(page.locator('.field-error')).toContainText('본인과 자녀');
  await expect(value(page)).toHaveText('—');
});

test('연차: 기준일이 오늘로 채워진다', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-05-04T03:00:00Z'));
  await page.goto('./pay/annual-leave/');
  await expect(page.locator('[name="base"]')).toHaveValue('2027-05-04');
  await page.locator('[name="start"]').fill('2027-01-04');
  await expect(value(page)).toHaveText('4일');
});

test('퍼가기: 코드를 복사하고, 다른 사이트의 iframe에서 도구만 보이며 기록을 남기지 않는다', async ({ page, baseURL }) => {
  await page.goto('./math/area/');
  await page.getByRole('button', { name: '퍼가기' }).click();
  const code = await page.getByLabel('퍼가기 코드').inputValue();
  expect(code).toContain('/math/area/?embed=1"');
  await page.getByRole('button', { name: '코드 복사' }).click();
  await expect(page.locator('#toast')).toContainText(/복사/).catch(() => expect(page.getByLabel('퍼가기 코드')).toBeFocused());

  // 가짜 응답으로 만든 페이지는 크롬이 로컬 주소의 iframe을 막으므로, 출처가 다른 실제 서버를 띄운다.
  const blog = createServer((_, res) => {
    res.setHeader('Content-Type', 'text/html');
    res.end(`<iframe src="${new URL('./math/area/?embed=1', baseURL)}" width="360" height="760"></iframe>`);
  });
  await new Promise<void>((done) => blog.listen(0, '127.0.0.1', done));
  await page.goto(`http://127.0.0.1:${(blog.address() as AddressInfo).port}/`);
  const frame = page.frameLocator('iframe');
  await expect(frame.getByRole('heading', { level: 1 })).toHaveText('평수 계산기');
  await expect(frame.locator('header.top')).toBeHidden();
  await expect(frame.locator('.guide')).toBeHidden();
  await expect(frame.getByRole('link', { name: '인슈위브에서 크게 보기' })).toHaveAttribute('target', '_blank');
  await frame.getByRole('button', { name: '예시 불러오기' }).click();
  await expect(frame.getByTestId('value')).toHaveText(/30\.25/);
  const inner = page.frames().find((f) => f.url().includes('embed=1'))!;
  expect(await inner.evaluate(() => localStorage.getItem('iw:v1:recent'))).toBeNull();
  blog.close();
});

test('민감한 도구에는 퍼가기가 없다', async ({ page }) => {
  await page.goto('./qr/wifi/?embed=1');
  await expect(page.locator('header.top')).toBeVisible();
  await expect(page.getByRole('button', { name: '퍼가기' })).toHaveCount(0);
});

test('가이드와 도구가 서로 이어진다', async ({ page }) => {
  await page.goto('./guide/');
  await page.getByRole('link', { name: /주휴수당, 나도/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('주휴수당');
  await page.locator('.related').getByRole('link', { name: /주휴수당 계산기/ }).click();
  await expect(page).toHaveURL(/\/pay\/weekly-allowance\/$/);
  await expect(page.locator('.guide').getByRole('link', { name: /주휴수당, 나도/ })).toBeVisible();
});

test.describe('오프라인', () => {
  test.use({ serviceWorkers: 'allow' });
  test('한 번 연 도구는 연결이 끊겨도 다시 열리고 계산한다', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'WebKit 자동화는 오프라인 서비스 워커를 지원하지 않는다');
    await page.goto('./time/sum/');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await expect.poll(() => page.evaluate(async () => (await (await caches.open('iw-assets-1')).keys()).length)).toBeGreaterThan(3);
    await expect.poll(() => page.evaluate(async () => (await (await caches.open('iw-pages-1')).keys()).length)).toBeGreaterThan(0);
    await context.setOffline(true);
    await page.reload();
    await page.getByRole('button', { name: '예시 불러오기' }).click();
    await expect(value(page)).not.toHaveText('—');
    expect(await page.evaluate(async () => (await (await caches.open('iw-pages-1')).keys()).map((r) => new URL(r.url).search).join(''))).toBe('');

    await context.setOffline(false);
    await page.goto('./privacy/');
    await page.getByRole('button', { name: '저장된 값 모두 지우기' }).click();
    await expect.poll(() => page.evaluate(async () => (await caches.keys()).length)).toBe(0);
  });
});

test('초당 연봉: 타이머가 흐른 시간만큼 올라가고, 멈춤·이어서·처음부터가 된다', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-24T00:00:00Z') });
  await page.goto('./pay/per-second/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('나는 1초에 얼마를 벌까?');
  await expect(page).toHaveTitle(/^초당 연봉 계산기/);
  const earned = page.getByTestId('earned');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(earned).toHaveCount(0);
  await page.locator('[name="salary"]').fill('40000000');
  await expect(value(page)).toHaveText('5.34원');
  await expect(earned).toHaveText('0.00원');
  await expect(page.locator('.ticker')).toContainText('세전 · 주 5일 · 하루 8시간 · 공휴일 미반영');

  await page.clock.pauseAt(new Date('2026-12-24T01:00:00Z'));
  await button('시작').click();
  await page.clock.runFor(10_000);
  await expect(earned).toHaveText('53.42원');
  await button('멈춤').click();
  await expect(page.locator('.ticker [role="status"]')).toHaveText('멈췄어요. 10초 동안 53.42원');
  await page.clock.runFor(5000);
  await expect(earned).toHaveText('53.42원');
  await button('이어서').click();
  // 다른 탭에 다녀온 것처럼 시간만 건너뛰어도 그동안 번 돈이 빠지지 않는다.
  await page.clock.fastForward(50_000);
  await expect(earned).toHaveText('320.51원');
  await expect(page.locator('.ticker')).toContainText('1분 0초 동안');
  await button('처음부터').click();
  await expect(earned).toHaveText('0.00원');
  await expect(button('처음부터')).toHaveCount(0);

  // 근무 조건을 바꾸면 새 금액으로 처음부터 센다.
  await button('시작').click();
  await page.clock.runFor(3000);
  await page.locator('.more summary').click();
  await page.locator('[name="days"]').fill('4');
  await expect(value(page)).toHaveText('6.68원');
  await expect(earned).toHaveText('0.00원');
  await expect(button('시작')).toBeVisible();
  await page.locator('[name="hours"]').fill('0');
  await expect(page.locator('.field-error')).toContainText('하루 근무시간');
  await expect(earned).toHaveCount(0);
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href]))).not.toMatch(/40000000|40,000,000/);
});
