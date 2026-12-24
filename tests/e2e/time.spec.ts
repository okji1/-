import { expect, test, type Page } from '@playwright/test';

const field = (page: Page, name: string) => page.locator(`[name="${name}"]`);
const value = (page: Page) => page.getByTestId('value');

test('검색 → 주간표 → 평일 복사 → 야간 변경 → 휴게 오류 → 복구 → 복사', async ({ page, isMobile, browserName }) => {
  const sent: string[] = [];
  page.on('request', (r) => sent.push(`${r.url()} ${r.postData() ?? ''}`));
  await page.goto('./');
  await page.getByRole('combobox').fill('출퇴근');
  await page.getByRole('combobox').press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('주간 근무시간 계산기');
  await expect(value(page)).toHaveText('—');

  await field(page, 'mon-start').fill('0900');
  await expect(field(page, 'mon-start')).toHaveValue('09:00');
  await field(page, 'mon-end').fill('18:00');
  await field(page, 'mon-rest').fill('60');
  await page.getByRole('button', { name: '평일에 복사' }).click();
  await expect(value(page)).toHaveText('40시간');

  await field(page, 'fri-start').fill('22:00');
  await expect(value(page)).toHaveText('—');
  await expect(page.locator('#fri-error')).toContainText('퇴근이 출근보다 빨라요');
  await field(page, 'fri-end').fill('06:00');
  await field(page, 'fri-next').check();
  await field(page, 'fri-rest').fill('30');
  await expect(value(page)).toHaveText('39시간 30분');
  await expect(page.locator('.result dl')).toContainText('39.5시간');
  await expect(page.locator('.result dl')).toContainText('5일');
  await expect(page.locator('.result dl')).toContainText('4시간 30분');

  await field(page, 'fri-rest').fill('481');
  await expect(value(page)).toHaveText('—');
  await expect(page.getByRole('button', { name: '결과 복사' })).toBeDisabled();
  await expect(field(page, 'fri-rest')).toHaveAttribute('aria-describedby', 'fri-error');
  await field(page, 'fri-rest').fill('30');
  await expect(page.getByTestId('live')).toHaveText('주간 합계 39시간 30분');
  if (browserName === 'chromium') {
    await page.getByRole('button', { name: '결과 복사' }).click();
    await expect(page.getByText('복사했어요')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('이번 주 39시간 30분 (39.5시간) · 5일 근무 · 휴게 4시간 30분 제외');
  }

  const kept = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href]));
  expect(kept).toContain('time-weekly');
  expect(kept).not.toMatch(/22:00|39시간|2370/);
  expect(sent.join('\n')).not.toMatch(/22:00|22%3A00|출퇴근|%EC%B6%9C/);

  await page.reload();
  await expect(field(page, 'mon-start')).toBeEnabled();
  await expect(field(page, 'mon-start')).toHaveValue('');
  await expect(value(page)).toHaveText('—');
  expect(isMobile).toBeDefined();
});

test('시간 차이 → 다음 날 안내 → 주간표 전달 → 요일 변경 → 뒤로가기', async ({ page }) => {
  await page.goto('./time/difference/');
  await field(page, 'start').fill('22:00');
  await field(page, 'end').fill('06:00');
  await expect(page.getByText('종료가 시작보다 빨라요').first()).toBeVisible();
  await expect(page.getByRole('button', { name: '주간표에 넣기' })).toBeDisabled();
  await page.getByRole('button', { name: '다음 날로 계산' }).click();
  await expect(value(page)).toHaveText('8시간 0분');
  await expect(page.locator('.result dl')).toContainText('480분');

  await page.getByRole('button', { name: '주간표에 넣기' }).click();
  await expect(page).toHaveURL(/\/time\/weekly\/$/);
  await expect(field(page, 'mon-start')).toHaveValue('22:00');
  await expect(field(page, 'mon-start')).toBeFocused();
  await page.getByLabel('가져온 근무를 넣을 요일').selectOption('fri');
  await expect(field(page, 'fri-end')).toHaveValue('06:00');
  await expect(field(page, 'mon-start')).toHaveValue('');
  await expect(value(page)).toHaveText('8시간');

  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('시간 차이 계산기');
  await expect(field(page, 'start')).toHaveValue('');
  await page.goForward();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('주간 근무시간 계산기');
  await expect(page.locator('[name="fri-start"]')).toHaveCount(0);
});

test('주간표: 덮어쓰기 확인, 비우기와 되돌리기, 예시, 초기화', async ({ page }) => {
  await page.goto('./time/weekly/');
  await field(page, 'mon-start').fill('09:00');
  await field(page, 'mon-end').fill('10:00');
  await page.getByRole('button', { name: '수요일 근무 추가' }).click();
  await expect(field(page, 'wed-start')).toBeFocused();
  await field(page, 'wed-start').fill('13:00');
  await field(page, 'wed-end').fill('15:00');
  await page.getByRole('button', { name: '평일에 복사' }).click();
  await expect(page.getByRole('dialog')).toContainText('수요일에 이미 입력한 근무가 있어요');
  await page.getByRole('button', { name: '취소' }).click();
  await expect(value(page)).toHaveText('3시간');
  await page.getByRole('button', { name: '수요일 비우기' }).click();
  await expect(value(page)).toHaveText('1시간');
  await page.getByRole('button', { name: '되돌리기' }).click();
  await expect(value(page)).toHaveText('3시간');
  await page.getByRole('button', { name: '예시 불러오기' }).click();
  await page.getByRole('button', { name: '바꾸기', exact: true }).click();
  await expect(value(page)).toHaveText('39시간 30분');
  await page.getByRole('button', { name: '초기화' }).click();
  await expect(value(page)).toHaveText('—');
  await expect(field(page, 'mon-start')).toBeFocused();
});

test('시간 합산: 줄 추가, 붙여넣기 방식, 원문 줄 번호 오류', async ({ page }) => {
  await page.goto('./time/sum/');
  const rows = page.getByRole('textbox', { name: /번째 시간/ });
  await rows.nth(0).fill('145');
  await rows.nth(1).fill('2:30');
  await expect(rows.nth(0)).toHaveValue('1:45');
  await expect(value(page)).toHaveText('4시간 15분');
  await expect(page.locator('.result dl')).toContainText('4.25시간');
  await rows.nth(1).press('Enter');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(2)).toBeFocused();
  await page.getByRole('radio', { name: '한꺼번에 붙여넣기' }).check();
  const area = page.getByRole('textbox', { name: /한 줄에 하나씩/ });
  await expect(area).toHaveValue('1:45\n2:30\n');
  await area.fill('1:00\n\n1:60');
  await expect(value(page)).toHaveText('—');
  await area.blur();
  await expect(page.locator('#sum-error')).toContainText('3번째 줄');
  await page.getByRole('radio', { name: '한 줄씩' }).check();
  await page.getByRole('button', { name: '3번째 줄 삭제' }).click();
  await expect(value(page)).toHaveText('1시간 0분');
});

test('예시 불러오기는 최근 사용에 남기지 않고, 직접 입력하면 남긴다', async ({ page }) => {
  await page.goto('./time/difference/');
  await page.getByRole('button', { name: '예시 불러오기' }).click();
  await expect(value(page)).toHaveText('8시간 0분');
  expect(await page.evaluate(() => localStorage.getItem('iw:v1:recent'))).toBeNull();
  await field(page, 'end').fill('07:00');
  await expect(value(page)).toHaveText('9시간 0분');
  await page.goto('./');
  await expect(page.locator('[data-recent] li')).toHaveText([/시간 차이 계산기/]);
  await page.locator('[data-clear-recent]').click();
  await expect(page.locator('[data-recent]')).toBeHidden();
});

test('모바일은 결과가 화면 밖일 때 하단 요약을 띄운다', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto('./time/weekly/');
  await page.getByRole('button', { name: '예시 불러오기' }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator('.result-bar')).toContainText('39시간 30분');
  await page.getByRole('button', { name: '결과 보기' }).click();
  await expect(page.locator('.result-bar')).toBeHidden();
  await expect(value(page)).toBeInViewport();
});
