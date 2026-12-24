import { expect, test, type Page } from '@playwright/test';
import catalog from '../../src/data/catalog.json' with { type: 'json' };
import { released } from '../../src/data/manifest';

const value = (page: Page) => page.getByTestId('value');
const result = (page: Page) => page.locator('.result');
const open = async (page: Page, id: string) => {
  await page.goto('.' + catalog.find((t) => t.id === id)!.path);
};

/** 카탈로그의 example을 화면에서 그대로 확인한다. 예시 불러오기 → 결과에 있어야 할 글. */
const examples: Record<string, (string | RegExp)[]> = {
  'time-difference': ['8시간 0분', '480분'],
  'time-sum': ['5시간 5분'],
  'time-weekly': ['39시간 30분'],
  'time-shift': ['18:00', '같은 날'],
  'time-offset': ['전날 23:50'],
  'time-speed': ['1시간', '30분'],
  'time-decimal': ['7.5시간', '450분'],
  'time-days': ['2일', '0주 2일'],
  'time-date-offset': ['2024년 4월 9일', '화요일'],
  'time-dday': ['D-30', 'D-Day', 'D+10'],
  'time-age': ['24세'],
  'time-weekdays': ['2일', '4일'],
  'math-percent': ['25% 증가'],
  'math-discount': ['7,500원', '2,500원'],
  'math-split': ['1명 3,334원', '2명 3,333원'],
  'math-area': ['30.25평'],
  'math-unit-price': ['상품 B', '600원', '550원'],
  'math-average': ['4', '3'],
  'math-ratio': ['12', '2 : 3 = 8 : 12'],
  'math-fuel': ['20km/L', '34,000원'],
  'text-count': ['3자', '2자', '5바이트', '1줄'],
  'text-spaces': [],
  'text-unique': ['1줄', '2줄'],
  'text-sort': ['3줄'],
  'text-replace': ['1번'],
  'text-lines': ['1곳'],
  'text-diff': ['−1 / +1'],
  'text-case': ['1자'],
  'dev-json': ['올바른 JSON'],
  'dev-url': ['완료'],
  'dev-base64': ['완료'],
  'dev-unix': ['1970-01-01 09:00:00 KST', '1970-01-01T00:00:00Z'],
  'dev-base': ['255', '11111111', '377'],
  'dev-color': ['255, 0, 0', '#FF0000'],
  'qr-link': ['완성'],
  'qr-wifi': ['완성'],
  'qr-memo': ['완성'],
  'money-simple': ['30,000원', '1,230,000원'],
  'money-compound': ['20,100원', '1,020,100원'],
  'money-loan': ['100,000원', '1,200,000원'],
  'pay-weekly-allowance': ['82,560원', '495,360원', '2,156,880원'],
  'pay-net-salary': ['2,665,440원', '133,000원', '334,560원'],
  'pay-per-second': ['5.34원', '321원', '19,231원', '31분 12초', '1.27원'],
  'pay-severance': ['1,080일', '88,641원', '92일'],
  'pay-annual-leave': ['16일', '2027년 3월 2일'],
  'pay-overtime': ['52,500원', '7,500원'],
};
const outputs: Record<string, string> = {
  'text-spaces': 'a b\n\n오늘 할 일',
  'text-unique': 'a\nb',
  'text-sort': 'a1\na2\na10',
  'text-replace': 'ba',
  'text-lines': 'a,b',
  'text-case': 'AB한',
  'dev-json': '[1,2]',
  'dev-url': '%EC%9D%B8%EC%8A%88%EC%9C%84%EB%B8%8C%20%EB%8F%84%EA%B5%AC',
  'dev-base64': 'YWJj',
};

for (const [id, texts] of Object.entries(examples)) {
  test(`${id}: 예시 결과가 맞고 초기화된다`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await open(page, id);
    await expect(value(page)).toHaveText('—');
    // 쓸 수 없는 버튼은 보이지 않고, 무엇을 넣을지 한 줄로 알려 준다.
    const copy = page.getByRole('button', { name: '결과 복사' });
    await expect(copy).toHaveCount(0);
    await expect(value(page)).toBeHidden();
    await expect(page.locator('.result-hint')).toContainText(/나와요|드려요|눌러/);
    await page.getByRole('button', { name: '예시 불러오기' }).click();
    await expect(value(page)).not.toHaveText('—');
    // 내용이 비밀일 수 있는 QR은 복사 버튼을 두지 않는다.
    await expect(copy).toHaveCount(['qr-wifi', 'qr-memo'].includes(id) ? 0 : 1);
    for (const text of texts) await expect(result(page)).toContainText(text);
    if (id in outputs) await expect(page.getByLabel('결과 내용')).toHaveValue(outputs[id]!);
    await page.getByRole('button', { name: '초기화' }).click();
    await expect(value(page)).toHaveText('—');
    expect(errors).toEqual([]);
  });
}

test('공개한 모든 도구에 화면 검사가 있다', () => {
  // media.spec.ts에서 따로 검사하는 도구
  const custom = ['image', 'random'];
  const missing = released.filter((id) => !(id in examples) && !custom.some((c) => id.startsWith(`${c}-`)));
  expect(missing).toEqual([]);
});

test('날짜 역순은 바꾸기 버튼으로 고친다', async ({ page }) => {
  await open(page, 'time-days');
  await page.locator('[name="start"]').fill('2025-01-10');
  await page.locator('[name="end"]').fill('2025-01-01');
  await expect(page.locator('.field-error')).toContainText('종료일이 시작일보다 빨라요');
  await page.getByRole('button', { name: '두 날짜 바꾸기' }).click();
  await expect(value(page)).toHaveText('9일');
});

test('미입력 오류는 칸을 떠난 뒤에 보이고, 설명으로 연결된다', async ({ page }) => {
  await open(page, 'math-discount');
  await page.locator('[name="price"]').fill('1000');
  await expect(page.locator('.field-error')).toHaveCount(0);
  const rate = page.locator('[name="rate"]');
  await rate.focus();
  await rate.blur();
  await expect(page.locator('.field-error')).toContainText('할인율을 입력해 주세요');
  const described = await rate.getAttribute('aria-describedby');
  await expect(page.locator(`[id="${described}"]`)).toContainText('할인율');
  await rate.fill('150');
  await expect(page.locator('.field-error')).toContainText('0부터 100까지');
  await expect(page.getByRole('button', { name: '결과 복사' })).toHaveCount(0);
});

test('디데이는 서울 자정이 지나면 바뀐다', async ({ page }) => {
  await page.clock.install({ time: new Date('2025-06-01T14:59:30Z') });
  await open(page, 'time-dday');
  await page.getByLabel('1번째 목표일', { exact: true }).fill('2025-06-02');
  await expect(value(page)).toHaveText('D-1');
  await page.clock.runFor(35_000);
  await expect(value(page)).toHaveText('D-Day');
});

test('긴 글 비교는 Worker로 처리하고 HTML을 글자로 보여 준다', async ({ page }) => {
  await open(page, 'text-diff');
  const lines = Array.from({ length: 900 }, (_, i) => `줄 번호 ${i}`);
  await page.locator('[name="before"]').fill(lines.join('\n'));
  await page.locator('[name="after"]').fill([...lines.slice(0, 899), '<img src=x onerror=alert(1)>'].join('\n'));
  await expect(value(page)).toHaveText('−1 / +1');
  await expect(page.locator('.diff .added code')).toHaveText('<img src=x onerror=alert(1)>');
  await expect(page.locator('.diff img')).toHaveCount(0);
});

test('1MB 글자수도 세고, 넘으면 결과를 막는다', async ({ page }) => {
  await open(page, 'text-count');
  await page.locator('[name="text"]').fill('가'.repeat(300_000));
  await expect(value(page)).toHaveText('300,000자');
  await page.locator('[name="text"]').fill('가'.repeat(400_000));
  await expect(value(page)).toHaveText('—');
  await expect(page.locator('.field-error')).toContainText('1MB');
});

test('자동 복사가 막히면 직접 고를 글을 준다', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } }));
  await open(page, 'math-area');
  await page.getByRole('button', { name: '예시 불러오기' }).click();
  await page.getByRole('button', { name: '결과 복사' }).click();
  await expect(page.locator('.manual-copy textarea')).toHaveValue('30.25평');
});
