import { readFileSync } from 'node:fs';
/** 도구 찾기 → 입력 → 결과 확인의 빠르기와 표시를 지키는 검사. */
import { expect, test, type Page } from '@playwright/test';
import { PNG } from 'pngjs';

const field = (page: Page, name: string) => page.locator(`[name="${name}"]`);
const value = (page: Page) => page.getByTestId('value');
const phone = { width: 390, height: 844 };

test('첫 화면에서 모든 분류로 바로 갈 수 있다', async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto('./');
  for (const name of ['급여·근로', '이미지', '금융']) await expect(page.getByRole('button', { name, exact: true })).toBeInViewport({ ratio: 1 });

  await page.goto('./tools/');
  const nav = page.getByRole('navigation', { name: '카테고리 바로 가기' });
  await expect(nav.getByRole('link')).toHaveCount(9);
  for (const link of await nav.getByRole('link').all()) await expect(link).toBeInViewport({ ratio: 1 });
  // 분류 아래로 도구가 네 개 넘게 보인다.
  await expect(page.locator('#time .card').nth(3)).toBeInViewport({ ratio: 1 });
  await nav.getByRole('link', { name: '이미지' }).click();
  await expect(page.getByRole('heading', { name: '이미지', exact: true })).toBeInViewport();
  await expect(page).toHaveURL(/#image$/);
  await page.locator('#image').getByRole('link', { name: '분류 고르기' }).click();
  await expect(nav.getByRole('link', { name: '이미지' })).toBeInViewport();
});

test('전체 도구의 카드와 별표를 키보드로 따로 고른다', async ({ page, browserName, isMobile }) => {
  test.skip(browserName === 'webkit' || isMobile, 'Safari는 기본 설정에서 Tab으로 링크를 고르지 않는다');
  await page.goto('./tools/');
  const card = page.locator('#pay .card').first();
  await card.getByRole('link').focus();
  await page.keyboard.press('Tab');
  await expect(card.getByRole('button')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(card.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/pay\/weekly-allowance\/$/);
});

test('검색 결과에 분류가 함께 보인다', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('combobox').fill('주휴');
  await expect(page.getByRole('option').first()).toContainText('급여·근로');
});

test('휴대폰에서는 제목이 폭을 다 쓰고 공통 버튼은 아래 줄에 있다', async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto('./time/weekly/');
  const title = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
  const share = (await page.getByRole('button', { name: '공유' }).boundingBox())!;
  expect(title.height).toBeLessThan(40);
  expect(share.y).toBeGreaterThan(title.y + title.height);
  await page.getByRole('button', { name: '퍼가기' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('주간표: 값이 있어도 이름표가 보이고, 요일 요약이 한 줄이다', async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto('./time/weekly/');
  const friday = page.getByRole('group', { name: '금요일' });
  await page.getByRole('button', { name: '예시 불러오기' }).click();
  for (const label of ['출근', '퇴근', '휴게(분)']) await expect(friday.getByText(label, { exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: '금요일 휴게(분)' })).toHaveValue('30');
  await expect(friday.locator('.worked')).toHaveText('실근무 7시간 30분');
  expect((await friday.locator('.worked').boundingBox())!.height).toBeLessThan(30);
});

test('주간표: 휴게 481분은 오류로 막고, 되돌리면 결과로 이동해 복사하고 고치던 칸으로 돌아온다', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto('./time/weekly/');
  await page.getByRole('button', { name: '예시 불러오기' }).click();
  await field(page, 'fri-rest').fill('481');
  await expect(page.locator('#fri-error')).toContainText('휴게시간은');
  await expect(value(page)).toHaveText('—');
  await expect(page.locator('.result-bar')).toHaveCount(0);
  await field(page, 'fri-rest').fill('30');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('.result-bar').getByRole('button', { name: '결과 보기' }).click();
  await expect(page.locator('.result')).toBeFocused();
  await expect(value(page)).toHaveText('39시간 30분');
  await expect(page.getByRole('button', { name: '결과 복사' })).toBeInViewport();
  await page.getByRole('button', { name: '입력 고치기' }).click();
  await expect(field(page, 'fri-rest')).toBeFocused();
  await expect(field(page, 'fri-rest')).toBeInViewport();
});

test('키보드가 열리면 하단 요약을 숨긴다', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto('./time/weekly/');
  await page.getByRole('button', { name: '예시 불러오기' }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator('.result-bar')).toBeVisible();
  const resize = (cut: number) =>
    page.evaluate((cut) => {
      const view = window.visualViewport!;
      const full = window.innerHeight;
      Object.defineProperty(view, 'height', { configurable: true, get: () => full - cut });
      view.dispatchEvent(new Event('resize'));
    }, cut);
  await resize(320);
  await expect(page.locator('.result-bar')).toHaveCount(0);
  await resize(0);
  await expect(page.locator('.result-bar')).toBeVisible();
});

test('주간표: 평일 복사는 월요일이 완성된 뒤에 나오고 한 번에 되돌린다', async ({ page }) => {
  await page.goto('./time/weekly/');
  const copy = page.getByRole('button', { name: '평일에 복사' });
  await expect(page.getByRole('button', { name: '초기화' })).toHaveCount(0);
  await field(page, 'mon-start').fill('09:00');
  await expect(copy).toHaveCount(0);
  await field(page, 'mon-end').fill('18:00');
  await page.getByRole('button', { name: '수요일 근무 추가' }).click();
  await field(page, 'wed-start').fill('10:00');
  await field(page, 'wed-end').fill('12:00');
  await copy.click();
  await expect(page.getByRole('dialog')).toContainText('수요일');
  await page.keyboard.press('Escape');
  await expect(field(page, 'wed-end')).toHaveValue('12:00');
  await copy.click();
  await page.getByRole('button', { name: '덮어쓰기' }).click();
  await expect(value(page)).toHaveText('45시간');
  await expect(page.getByRole('button', { name: '되돌리기' })).toBeFocused();
  await page.getByRole('button', { name: '되돌리기' }).click();
  await expect(value(page)).toHaveText('11시간');
  await expect(field(page, 'wed-start')).toHaveValue('10:00');
  await page.getByRole('button', { name: '초기화' }).click();
  await expect(value(page)).toHaveText('—');
  await page.getByRole('button', { name: '되돌리기' }).click();
  await expect(value(page)).toHaveText('11시간');
});

test('금액 칸은 쉼표를 넣어 보이고 커서를 지킨다', async ({ page }) => {
  await page.goto('./pay/net-salary/');
  const amount = field(page, 'amount');
  const caret = () => amount.evaluate((el: HTMLInputElement) => [el.value, el.selectionStart]);
  const put = (at: number) => amount.evaluate((el: HTMLInputElement, at) => el.setSelectionRange(at, at), at);
  await amount.click();
  await page.keyboard.type('36000000');
  expect(await caret()).toEqual(['36,000,000', 10]);
  await put(2); // 36|,000,000
  await page.keyboard.type('5');
  expect(await caret()).toEqual(['365,000,000', 3]);
  await page.keyboard.press('Backspace');
  expect(await caret()).toEqual(['36,000,000', 2]);
  await put(3); // 36,|000,000 쉼표를 건너뛰고 6을 지운다
  await page.keyboard.press('Backspace');
  expect(await caret()).toEqual(['3,000,000', 1]);
  await page.keyboard.press('Delete');
  expect(await caret()).toEqual(['300,000', 1]);
  await amount.fill('3,600만');
  await amount.blur();
  await expect(page.locator('.field-error')).toContainText('숫자만');
});

test('연봉과 월급을 바꾸면 금액의 기준을 알려 주고, 추가 조건의 오류는 펼쳐서 보여 준다', async ({ page }) => {
  await page.goto('./pay/net-salary/');
  await page.getByLabel('세전 연봉 (1년 금액)').fill('36000000');
  await expect(page.getByText('한 달 3,000,000원으로 나눠')).toBeVisible();
  await expect(value(page)).toHaveText('2,665,440원');
  await expect(page.locator('.result-label')).toHaveText('한 달 예상 실수령액');
  await page.getByRole('radio', { name: '월급' }).check();
  await expect(page.getByLabel('세전 월급 (한 달 금액)')).toHaveValue('36,000,000');
  await expect(page.getByText('1년이면 432,000,000원')).toBeVisible();
  await page.getByRole('radio', { name: '연봉' }).check();
  await expect(page.locator('.more summary')).toContainText('비과세 200,000원 · 가족 1명 · 자녀 0명');
  await page.locator('.more summary').click();
  await field(page, 'children').fill('3');
  await page.locator('.more summary').click();
  await expect(page.locator('.more .field-error')).toBeVisible();
  await field(page, 'children').fill('0');
  await page.getByRole('link', { name: '계산 근거 보기' }).click();
  await expect(page.getByRole('heading', { name: '계산 방식' })).toBeInViewport();
  await expect(value(page)).toHaveText('2,665,440원');
});

test('이미지를 여는 동안에는 시작 버튼이 잠기고 이전 결과가 사라진다', async ({ page }) => {
  await page.goto('./image/compress/');
  const png = new PNG({ width: 200, height: 200 });
  for (let i = 0; i < png.data.length; i++) png.data[i] = i % 4 === 3 ? 255 : (i * 7919) % 251;
  const buffer = PNG.sync.write(png);
  const input = page.locator('input[type="file"]');
  const run = page.locator('form.panel button[type="submit"]');
  await expect(run).toHaveText('이미지를 먼저 골라 주세요');
  await expect(run).toBeDisabled();
  await expect(input).toBeEnabled();
  await input.setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer });
  await expect(run).toHaveText('용량 줄이기');
  await run.click();
  await expect(value(page)).toHaveText(/KB$/);

  // 파일 읽기를 붙잡아 여는 중인 상태를 만든다.
  await page.evaluate(() => {
    const read = Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer = async function () {
      await new Promise<void>((go) => ((window as unknown as { go: () => void }).go = go));
      return read.call(this);
    };
  });
  await input.setInputFiles({ name: 'b.png', mimeType: 'image/png', buffer });
  await expect(run).toHaveText('이미지를 여는 중이에요…');
  await expect(run).toBeDisabled();
  await expect(value(page)).toHaveText('—');
  await page.evaluate(() => (window as unknown as { go: () => void }).go());
  await expect(run).toBeEnabled();
  await expect(page.locator('.source .hint')).toContainText('b.png');
});

test('가이드 첫 화면에서 계산기로 바로 간다', async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto('./guide/timesheet/');
  const start = page.getByRole('link', { name: '주간 근무시간 계산하기' });
  await expect(start).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.guide').getByRole('link', { name: '시간 소수 변환기' })).toHaveAttribute('href', /time\/decimal/);
  await start.click();
  await expect(page).toHaveURL(/\/time\/weekly\/$/);
});

const TABLE = ['요일\t출근\t퇴근\t휴게(분)', '월\t09:00\t18:00\t60', '화\t09:00\t18:00\t60', '수\t9시쯤\t18:00\t60', '금\t22:00\t06:00\t30'].join('\n');

test('주간표: 엑셀에서 붙여넣은 줄을 확인하고 한 번에 반영하고 되돌린다', async ({ page }) => {
  await page.goto('./time/weekly/');
  await page.locator('[name="mon-start"]').fill('08:00');
  await page.getByRole('button', { name: '엑셀에서 붙여넣기' }).click();
  const dialog = page.getByRole('dialog', { name: '엑셀에서 붙여넣기' });
  await expect(dialog.getByRole('button', { name: '반영하기' })).toBeDisabled();
  await dialog.getByLabel('붙여넣을 근무표').fill(TABLE);
  await expect(dialog.getByRole('status')).toHaveText('3일을 읽었어요. 1줄은 확인이 필요해요.');
  await expect(dialog.getByText('4번째 줄')).toBeVisible();
  await expect(dialog.getByText('출근 시각을 읽지 못했어요')).toBeVisible();
  await expect(dialog.getByText('1줄은 다음 날 퇴근으로 봤어요')).toBeVisible();
  await expect(dialog.getByText('월요일에 적어 둔 근무는')).toBeVisible();
  await dialog.getByLabel('붙여넣을 근무표').fill(TABLE.replace('9시쯤', '9시'));
  await dialog.getByRole('button', { name: '4일 반영하기' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId('value')).toHaveText('31시간 30분');
  await expect(page.locator('[name="fri-next"]')).toBeChecked();
  await page.locator('[data-undo]').click();
  await expect(page.locator('[name="mon-start"]')).toHaveValue('08:00');
  await expect(page.locator('[name="tue-start"]')).toHaveCount(0);
});

test('주간표: 붙여넣기를 취소하면 그대로이고, 칸에 표를 붙여넣어도 그 요일부터 읽는다', async ({ page }) => {
  await page.goto('./time/weekly/');
  await page.locator('[data-add="wed"]').click();
  await page.locator('[name="wed-start"]').evaluate((el) => {
    const data = new DataTransfer();
    data.setData('text/plain', '09:00\t18:00\t60\n10:00\t15:00\t0\n');
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  });
  const dialog = page.getByRole('dialog', { name: '엑셀에서 붙여넣기' });
  await expect(dialog.getByText('수요일부터 차례로 넣어요')).toBeVisible();
  await dialog.getByRole('button', { name: '취소' }).click();
  await expect(page.locator('[name="wed-start"]')).toHaveValue('');
  await expect(page.getByTestId('value')).toBeHidden();
});

test('주간표: CSV를 내려받아 다시 붙여넣으면 같은 합계가 나온다', async ({ page }) => {
  await page.goto('./time/weekly/');
  await expect(page.getByRole('link', { name: 'CSV로 저장' })).toHaveCount(0);
  await page.getByRole('button', { name: '예시 불러오기' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'CSV로 저장' }).click()]);
  expect(file.suggestedFilename()).toMatch(/^주간근무표-\d{4}-\d{2}-\d{2}\.csv$/);
  const csv = readFileSync((await file.path())!, 'utf8');
  expect(csv).toContain('금,22:00,06:00,Y,30,450,7.5\r\n합계,,,,270,2370,39.5');
  await page.getByRole('button', { name: '초기화' }).click();
  await page.locator('[data-paste]').click();
  await page.getByLabel('붙여넣을 근무표').fill(csv);
  await page.locator('[data-apply]').click();
  await expect(page.getByTestId('value')).toHaveText('39시간 30분');
});

test('실수령액: 기준마다 금액 예시가 다르고, 바꾸면 넣어 둔 금액을 어떻게 읽는지 알린다', async ({ page }) => {
  await page.goto('./pay/net-salary/');
  const amount = page.locator('[name="amount"]');
  await expect(amount).toHaveAttribute('placeholder', '예: 36,000,000');
  await page.getByRole('radio', { name: '월급' }).check();
  await expect(amount).toHaveAttribute('placeholder', '예: 3,000,000');
  await expect(page.getByText('넣어 둔')).toHaveCount(0);
  await page.getByRole('radio', { name: '연봉' }).check();
  await amount.fill('36000000');
  await expect(page.getByTestId('value')).toHaveText('2,665,440원');
  await page.getByRole('radio', { name: '월급' }).check();
  await expect(page.getByText('넣어 둔 36,000,000원을 이제 월급으로 계산해요.')).toBeVisible();
  await page.getByRole('button', { name: '월급 3,000,000원으로 바꾸기' }).click();
  await expect(amount).toHaveValue('3,000,000');
  await expect(amount).toBeFocused();
  await expect(page.getByTestId('value')).toHaveText('2,665,440원');
  await expect(page.getByText('넣어 둔')).toHaveCount(0);
});

test('홈 추천은 서로 다른 분류이고, 가이드 목록은 첫 화면에서 주제로 이동한다', async ({ page }) => {
  await page.goto('./');
  const first = page.locator('section', { has: page.getByRole('heading', { name: '바로 쓰는 도구' }) }).locator('.cards h3, .cards strong, .cards a');
  await expect(first.filter({ hasText: '주간 근무시간 계산기' }).first()).toBeVisible();
  await expect(first.filter({ hasText: '글자수 세기' }).first()).toBeVisible();
  await expect(first.filter({ hasText: '이미지 용량 줄이기' }).first()).toBeVisible();
  await page.goto('./guide/');
  const topics = page.getByRole('navigation', { name: '주제 바로 가기' });
  await expect(topics.getByRole('link')).toHaveCount(6);
  await expect(topics.getByRole('link', { name: '인슈위브 활용' })).toBeInViewport();
  await topics.getByRole('link', { name: '생활 계산' }).click();
  await expect(page.getByRole('heading', { name: '생활 계산' })).toBeInViewport();
});
