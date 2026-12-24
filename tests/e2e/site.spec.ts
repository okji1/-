import { readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import catalog from '../../src/data/catalog.json' with { type: 'json' };
import { released } from '../../src/data/manifest';

const tools = catalog.filter((t) => released.includes(t.id));
const categories = [...new Set(tools.map((t) => t.category))];
const guides = readdirSync('src/content/guides').map((file) => `/guide/${file.replace('.md', '')}/`);
const paths = ['/', '/tools/', '/favorites/', '/guide/', ...guides, '/about/', '/privacy/', '/terms/', ...categories.map((c) => `/${c}/`), ...tools.map((t) => t.path)];
const base = (process.env.BASE_PATH || '/').replace(/\/$/, '');
const indexable = process.env.PUBLIC_INDEXABLE === 'true';

test('모든 페이지의 제목·설명·canonical·H1·내부 링크가 올바르다', async ({ request, browserName }, info) => {
  test.skip(info.project.name !== 'chrome' || browserName !== 'chromium', '한 번만 검사한다');
  const titles = new Set<string>();
  const links = new Set<string>();
  for (const path of paths) {
    const response = await request.get(base + path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    const title = /<title>([^<]+)</.exec(html)![1]!;
    expect(titles.has(title), `중복 제목 ${title}`).toBe(false);
    titles.add(title);
    expect(html.match(/<h1[\s>]/g), path).toHaveLength(1);
    expect(html).toMatch(/<html[^>]* lang="ko"/);
    expect(html, `취소선 ${path}`).not.toContain('<del>');
    expect(html).toMatch(/<meta name="description" content="[^"]{20,}"/);
    expect(new URL(/<link rel="canonical" href="([^"]+)"/.exec(html)![1]!).pathname).toBe(base + path);
    expect(html.includes('content="noindex"'), `noindex ${path}`).toBe(!indexable || path === '/favorites/');
    expect(html).not.toMatch(/googlesyndication|data-ad\b|data-consent[ >]/);
    if (tools.some((t) => t.path === path)) {
      expect(html).toContain('"@type":"BreadcrumbList"');
      expect(html).toContain('"@type":"WebApplication"');
      expect(html).toContain('자주 묻는 질문');
    }
    for (const [, href] of html.matchAll(/<a [^>]*href="([^"]+)"/g)) if (href!.startsWith('/')) links.add(href!);
  }
  const queue = [...links];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let link; (link = queue.pop()); ) expect((await request.get(link)).status(), link).toBe(200);
  }));

  const map = await (await request.get(`${base}/sitemap.xml`)).text();
  const listed = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);
  const expected = indexable ? paths.filter((p) => p !== '/favorites/').map((p) => base + p) : [];
  expect(listed.sort()).toEqual(expected.sort());
  const robots = await (await request.get(`${base}/robots.txt`)).text();
  expect(robots.includes('/sitemap.xml')).toBe(indexable);
  expect((await request.get(`${base}/og.png`)).status()).toBe(200);
});

test('없는 경로는 404와 안내를 준다', async ({ page }) => {
  const response = await page.goto('./time/nothing/');
  expect(response!.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('페이지를 찾을 수 없어요');
  await expect(page.locator('#search-dialog input')).toBeEnabled();
  await page.getByRole('link', { name: '도구 검색' }).click();
  await expect(page.getByRole('dialog').getByRole('combobox')).toBeFocused();
});

const sizes = [{ width: 320, height: 640 }, { width: 360, height: 800 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }];
const parts = 4;
for (let part = 0; part < parts; part++) {
  test(`네 가지 화면 폭에서 가로 넘침이 없다 (${part + 1}/${parts})`, async ({ page }, info) => {
    test.skip(info.project.name !== 'chrome');
    for (const path of paths.filter((_, i) => i % parts === part)) {
      await page.goto('.' + path);
      for (const size of sizes) {
        await page.setViewportSize(size);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(over, `${path} ${size.width}px`).toBeLessThanOrEqual(0);
      }
    }
  });
}

test('키보드만으로 검색하고, Esc와 결과 없음을 처리한다', async ({ page, isMobile }) => {
  await page.goto('./');
  const box = page.getByRole('combobox');
  await box.fill('시간');
  const options = page.getByRole('option');
  await expect(options.first()).toBeVisible();
  await box.press('ArrowDown');
  await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
  await box.press('Escape');
  await expect(options.first()).toBeHidden();
  await expect(box).toBeFocused();
  await box.fill('없는도구이름');
  await page.getByRole('button', { name: '검색어 지우기' }).click();
  await expect(box).toHaveValue('');
  await expect(box).toBeFocused();
  // 한글 조합 중 Enter는 무시한다.
  await box.fill('알바');
  await box.dispatchEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true });
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('무엇을 계산할까요?');
  await box.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('주간 근무시간 계산기');
  expect(isMobile).toBeDefined();
});

test('즐겨찾기를 담고 빼고, 테마를 기억한다', async ({ page }) => {
  await page.goto('./favorites/');
  await expect(page.getByText('별표를 누르면 여기에 모여요')).toBeVisible();
  await page.goto('./time/weekly/');
  const star = page.getByRole('button', { name: '주간 근무시간 계산기 즐겨찾기' });
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await page.goto('./favorites/');
  await expect(page.locator('[data-favorite-list] > :visible')).toHaveCount(1);
  await star.click();
  await expect(page.getByText('별표를 누르면 여기에 모여요')).toBeVisible();
  const toggle = page.locator('[data-theme-toggle]');
  await toggle.click();
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('./privacy/');
  await page.getByRole('button', { name: '저장된 값 모두 지우기' }).click();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('iw:')))).toEqual([]);
});

test('저장이 막힌 브라우저에서도 계산하고, 즐겨찾기는 이번 방문 동안 이어진다', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } });
  });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./time/difference/');
  await page.locator('[name="start"]').fill('09:00');
  await page.locator('[name="end"]').fill('18:00');
  await expect(page.getByTestId('value')).toHaveText('9시간 0분');
  await page.getByRole('button', { name: '시간 차이 계산기 즐겨찾기' }).click();
  await expect(page.locator('#toast')).toContainText('이번 방문 동안만');
  await page.getByRole('link', { name: '즐겨찾기', exact: true }).click();
  await expect(page.locator('[data-favorite-list] > :visible')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('카테고리 페이지는 도구 고르는 법과 관련 가이드를 보여 준다', async ({ page }) => {
  await page.goto('./image/');
  const about = page.locator('.guide');
  await expect(about.getByRole('heading', { name: '어떤 도구를 쓰면 될까요?' })).toBeVisible();
  await about.getByRole('link', { name: '사진 용량, 화질을 지키면서 줄이는 순서' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('사진 용량, 화질을 지키면서 줄이는 순서');
  await page.getByRole('link', { name: '이미지 용량 줄이기' }).first().click();
  await expect(page).toHaveURL(/image\/compress\/$/);
});

test('개인정보처리방침은 광고 쿠키와 맞춤 광고를 끄는 곳을 알린다', async ({ page }) => {
  await page.goto('./privacy/');
  await expect(page.getByRole('link', { name: 'Google 광고 설정' })).toHaveAttribute('href', 'https://adssettings.google.com/');
  await expect(page.locator('.guide')).toContainText('제3자 광고 사업자');
});
