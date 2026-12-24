import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import jsQRModule from 'jsqr';
import { PNG } from 'pngjs';
import { exif } from '../unit/bytes';

const jsQR = (jsQRModule as unknown as { default?: typeof jsQRModule }).default ?? jsQRModule;
const value = (page: Page) => page.getByTestId('value');

async function download(page: Page, name: RegExp): Promise<{ bytes: Buffer; file: string }> {
  const waiting = page.waitForEvent('download');
  await page.getByRole('link', { name }).click();
  const item = await waiting;
  return { bytes: await readFile((await item.path())!), file: item.suggestedFilename() };
}

/** 네 모서리 색이 다른 그림: 왼쪽 위 빨강, 오른쪽 위 초록, 왼쪽 아래 파랑, 오른쪽 아래 투명 */
function sample(width: number, height: number): Buffer {
  const png = new PNG({ width, height });
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const left = x < width / 2;
      const top = y < height / 2;
      png.data.set(top ? (left ? [255, 0, 0, 255] : [0, 255, 0, 255]) : left ? [0, 0, 255, 255] : [0, 0, 0, 0], (y * width + x) * 4);
    }
  return PNG.sync.write(png);
}
const pixel = (png: PNG, x: number, y: number) => [...png.data.subarray((y * png.width + x) * 4, (y * png.width + x) * 4 + 4)];
async function choose(page: Page, buffer: Buffer, name = '사진.png', mimeType = 'image/png') {
  const input = page.locator('input[type="file"]');
  await expect(input).toBeEnabled();
  await input.setInputFiles({ name, mimeType, buffer });
}
/** 도구의 실행 버튼. 즐겨찾기 버튼 이름과 겹치지 않게 폼 안에서 찾는다. */
const act = (page: Page) => page.locator('form.panel button[type="submit"]').click();
const picked = (page: Page, text: string) => expect(page.locator('.source .hint')).toContainText(text);

/** 브라우저로 JPEG를 만들고 방향 6(시계방향 90도)과 GPS가 든 EXIF를 끼워 넣는다. */
async function gpsJpeg(page: Page): Promise<Buffer> {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 32;
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#f00';
    c.fillRect(0, 0, 32, 32);
    c.fillStyle = '#00f';
    c.fillRect(32, 0, 32, 32);
    return canvas.toDataURL('image/jpeg', 0.95).split(',')[1]!;
  });
  const raw = Buffer.from(base64, 'base64');
  return Buffer.concat([raw.subarray(0, 2), Buffer.from(exif(6)), raw.subarray(2)]);
}

test('링크, 와이파이, 텍스트 QR을 내려받아 다시 스캔하면 일치한다', async ({ page }) => {
  const read = async () => {
    const { bytes, file } = await download(page, /PNG 내려받기/);
    expect(file).toMatch(/-qr\.png$/);
    const png = PNG.sync.read(bytes);
    expect(png.width).toBe(png.height);
    return jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data;
  };
  const sent: string[] = [];
  page.on('request', (r) => sent.push(r.url() + (r.postData() ?? '')));
  await page.goto('./qr/link/');
  await page.locator('[name="url"]').fill('https://example.org/');
  await expect(value(page)).toHaveText('완성');
  expect(await read()).toBe('https://example.org/');

  await page.goto('./qr/wifi/');
  await page.locator('[name="ssid"]').fill('우리;집');
  await page.locator('[name="password"]').fill('pa:ss"12\\');
  await expect(value(page)).toHaveText('완성');
  expect(await read()).toBe('WIFI:T:WPA;S:우리\\;집;P:pa\\:ss\\"12\\\\;H:false;;');
  await expect(page.locator('[name="password"]')).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: '보기', exact: true }).click();
  await expect(page.locator('[name="password"]')).toHaveAttribute('type', 'text');
  await expect(page.getByRole('button', { name: '결과 복사' })).toHaveCount(0);

  await page.goto('./qr/memo/');
  await page.locator('[name="text"]').fill('안녕\n두 번째 줄');
  await expect(value(page)).toHaveText('완성');
  expect(await read()).toBe('안녕\n두 번째 줄');
  expect(sent.join('\n')).not.toMatch(/pa:ss|pa%3Ass|example\.org|%EC%95%88%EB%85%95/);
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toMatch(/pa:ss|example\.org|안녕/);
});

test('크기 변경: 800×600을 폭 400으로 바꾸면 400×300 PNG', async ({ page }) => {
  await page.goto('./image/resize/');
  await choose(page, sample(800, 600));
  await picked(page, '800×600');
  await page.locator('[name="size"]').fill('400');
  await act(page);
  await expect(value(page)).toHaveText('400×300');
  const { bytes, file } = await download(page, /내려받기/);
  expect(file).toBe('사진-400x300.png');
  const png = PNG.sync.read(bytes);
  expect([png.width, png.height]).toEqual([400, 300]);
  await page.locator('[name="size"]').fill('401');
  await expect(value(page)).toHaveText('—');
});

test('형식 변환: PNG를 JPEG로 바꾸면 투명한 곳이 흰색이 된다', async ({ page }) => {
  await page.goto('./image/convert/');
  await choose(page, sample(40, 40));
  await picked(page, '40×40');
  await act(page);
  await expect(value(page)).toHaveText('40×40');
  const { bytes, file } = await download(page, /내려받기/);
  expect(file).toBe('사진-converted.jpg');
  expect(bytes.subarray(0, 3).toString('hex')).toBe('ffd8ff');
  const corner = await page.evaluate(async (data) => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))]));
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 40;
    const c = canvas.getContext('2d')!;
    c.drawImage(image, 0, 0);
    return [...c.getImageData(35, 35, 1, 1).data];
  }, bytes.toString('base64'));
  expect(Math.min(...corner)).toBeGreaterThan(245);

  // WebP는 실제로 WebP가 만들어졌거나, 지원하지 않는다고 알려야 한다.
  await page.getByRole('radio', { name: 'WebP' }).check();
  await act(page);
  await expect(page.locator('.result')).toContainText(/image\/webp|고른 형식으로 저장할 수 없어요/);
});

test('자르기: 0,0,50,50은 50×50이고 범위 밖은 막는다', async ({ page }) => {
  await page.goto('./image/crop/');
  await choose(page, sample(200, 100));
  await expect(page.locator('[name="width"]')).toHaveValue('200');
  await page.locator('[name="width"]').fill('50');
  await page.locator('[name="height"]').fill('50');
  await act(page);
  await expect(value(page)).toHaveText('50×50');
  const png = PNG.sync.read((await download(page, /내려받기/)).bytes);
  expect([png.width, png.height]).toEqual([50, 50]);
  expect(pixel(png, 10, 10)).toEqual([255, 0, 0, 255]);
  await page.locator('[name="x"]').fill('151');
  await act(page);
  await expect(page.locator('.field-error')).toContainText('200px를 벗어나요');
  await page.getByRole('button', { name: '가운데 정사각형' }).click();
  await expect(page.locator('[name="x"]')).toHaveValue('50');
  await expect(page.locator('[name="width"]')).toHaveValue('100');
});

test('회전: 90도 돌리면 가로세로가 바뀌고 왼쪽 위가 오른쪽 위로 간다', async ({ page }) => {
  await page.goto('./image/rotate/');
  await choose(page, sample(64, 48));
  await picked(page, '64×48');
  await act(page);
  await expect(value(page)).toHaveText('48×64');
  let png = PNG.sync.read((await download(page, /내려받기/)).bytes);
  expect([png.width, png.height]).toEqual([48, 64]);
  expect(pixel(png, 47, 0)).toEqual([255, 0, 0, 255]);
  expect(pixel(png, 0, 0)).toEqual([0, 0, 255, 255]);
  await page.getByRole('checkbox', { name: /좌우 뒤집기/ }).check();
  await act(page);
  await expect(value(page)).toHaveText('48×64');
  png = PNG.sync.read((await download(page, /내려받기/)).bytes);
  expect(pixel(png, 0, 0)).toEqual([255, 0, 0, 255]);
});

test('위치정보 지우기: GPS가 든 JPEG의 방향을 한 번만 반영하고 정보 없는 PNG로 만든다', async ({ page }) => {
  await page.goto('./image/metadata/');
  await choose(page, await gpsJpeg(page), 'IMG_1.jpg', 'image/jpeg');
  await picked(page, '32×64');
  await act(page);
  await expect(value(page)).toHaveText('32×64');
  await expect(page.locator('.result')).toContainText('있었어요');
  const { bytes, file } = await download(page, /내려받기/);
  expect(file).toBe('IMG_1-clean.png');
  expect(bytes.includes('Exif')).toBe(false);
  expect(bytes.includes('eXIf')).toBe(false);
  const png = PNG.sync.read(bytes);
  expect(pixel(png, 16, 5)[0]).toBeGreaterThan(200);
  expect(pixel(png, 16, 58)[2]).toBeGreaterThan(200);
});

test('용량 줄이기: 전후 크기를 보여 주고, 커지면 원본을 권한다', async ({ page }) => {
  await page.goto('./image/compress/');
  const noisy = new PNG({ width: 300, height: 300 });
  for (let i = 0; i < noisy.data.length; i++) noisy.data[i] = i % 4 === 3 ? 255 : (i * 7919) % 251;
  await choose(page, PNG.sync.write(noisy));
  await page.locator('[name="quality"]').fill('30');
  await act(page);
  await expect(value(page)).toHaveText(/^[\d.]+KB$/);
  await expect(page.locator('.result-sub')).toHaveText(/^원본보다 \d+% 줄었어요$/);
  await expect(page.locator('.result dl')).toContainText('300×300');
  await expect(page.locator('.result dl')).toContainText('JPEG');
  const small = await download(page, /내려받기/);
  expect(small.file).toBe('사진-small.jpg');
  expect(small.bytes.subarray(0, 3).toString('hex')).toBe('ffd8ff');
  await choose(page, sample(8, 8));
  await picked(page, '8×8');
  await expect(value(page)).toHaveText('—');
  await act(page);
  await expect(page.locator('.result')).toContainText('원본이 이미 더 작아요');
  await expect(page.locator('.result-sub')).toHaveText(/커졌어요$/);
  await expect(page.getByRole('link', { name: '그래도 내려받기' })).toBeVisible();
  // 읽지 못하는 파일을 고르면 이전 결과를 지우고, 실행 버튼이 다음 할 일을 말한다.
  await choose(page, Buffer.from('GIF89a....'), 'a.gif', 'image/gif');
  await expect(page.locator('#file-error')).toBeVisible();
  await expect(value(page)).toHaveText('—');
  await expect(page.getByRole('button', { name: '이미지를 먼저 골라 주세요' })).toBeDisabled();
});

test('용량 줄이기: 목표를 넣으면 그 이하로 맞추고, 못 맞추거나 이미 작으면 알린다', async ({ page }) => {
  await page.goto('./image/compress/');
  const noisy = new PNG({ width: 900, height: 600 });
  for (let i = 0; i < noisy.data.length; i++) noisy.data[i] = i % 4 === 3 ? 255 : (i * 7919 + (i >> 9) * 31) % 251;
  await choose(page, PNG.sync.write(noisy));
  await picked(page, '900×600');
  await page.getByRole('radio', { name: '목표 용량 맞추기' }).check();
  await expect(page.locator('[name="quality"]')).toHaveCount(0);
  await act(page);
  await expect(page.locator('.field-error')).toContainText('목표 용량');

  await page.locator('[name="target"]').fill('40');
  await act(page);
  await expect(page.locator('.result-sub')).toHaveText('40KB 이하로 맞췄어요');
  await expect(page.locator('.result dl')).toContainText('(원본 900×600)');
  const small = await download(page, /^내려받기$/);
  expect(small.bytes.subarray(0, 3).toString('hex')).toBe('ffd8ff');
  expect(small.bytes.length).toBeLessThanOrEqual(40_000);
  expect(small.bytes.length).toBeGreaterThan(28_000);

  // 가로세로를 지키면 품질만으로 5KB가 될 수 없다.
  await page.locator('[name="target"]').fill('5');
  await expect(value(page)).toHaveText('—');
  await page.getByRole('checkbox', { name: '필요하면 가로세로도 줄이기' }).uncheck();
  await act(page);
  await expect(page.locator('.result-sub')).toHaveText('5KB 이하로 맞추지 못했어요');
  await expect(page.locator('.result dl')).not.toContainText('원본 900×600');
  await expect(page.getByRole('link', { name: '그래도 내려받기' })).toBeVisible();

  await page.locator('[name="target"]').fill('5');
  await page.locator('[name="unit"]').selectOption('MB');
  await act(page);
  await expect(page.locator('.result-sub')).toHaveText('이미 5MB 이하예요');
  await expect(page.locator('.result').getByRole('link', { name: /내려받기/ })).toHaveCount(0);
});

test('열 수 없는 파일은 이유를 알리고 다시 고를 수 있다', async ({ page }) => {
  await page.goto('./image/resize/');
  await choose(page, Buffer.from('GIF89a....'), 'a.gif', 'image/gif');
  await expect(page.locator('#file-error')).toContainText('JPEG, PNG, WebP');
  await choose(page, sample(20, 10).subarray(0, 60));
  await expect(page.locator('#file-error')).toBeVisible();
  await choose(page, sample(20, 10));
  await picked(page, '20×10');
  await expect(page.locator('#file-error')).toHaveCount(0);
  await page.getByRole('button', { name: '초기화' }).click();
  await expect(page.locator('.source')).toHaveCount(0);
});

test('추첨 도구는 누를 때만 실행하고, 값이 바뀌면 결과를 지운다', async ({ page }) => {
  await page.goto('./random/pick/');
  await page.locator('[name="names"]').fill('하나\n두리\n세찬');
  await page.locator('[name="count"]').fill('3');
  await expect(value(page)).toHaveText('—');
  await act(page);
  const names = (await page.getByLabel('결과 내용').inputValue()).split('\n');
  expect(names.sort()).toEqual(['두리', '세찬', '하나'].sort());
  await page.locator('[name="names"]').fill('하나\n하나');
  await expect(value(page)).toHaveText('—');
  await act(page);
  await expect(page.locator('.field-error')).toContainText('‘하나’');

  await page.goto('./random/teams/');
  await page.getByRole('button', { name: '예시 불러오기' }).click();
  await act(page);
  await expect(page.locator('.result dt')).toHaveText(['1팀 (3명)', '2팀 (2명)', '3팀 (2명)']);

  await page.goto('./random/number/');
  await page.getByRole('button', { name: '예시 불러오기' }).click();
  await act(page);
  await expect(value(page)).toHaveText(/^[123], [123], [123]$/);

  await page.goto('./random/shuffle/');
  await page.getByRole('button', { name: '예시 불러오기' }).click();
  await act(page);
  await expect(page.locator('.result')).toContainText('3명');
});

test('대출 상환표는 0원으로 끝나고 화면 안에서 스크롤된다', async ({ page }) => {
  await page.goto('./money/loan/');
  await page.locator('[name="principal"]').fill('100000000');
  await page.locator('[name="rate"]').fill('4');
  await page.locator('[name="months"]').fill('360');
  await expect(value(page)).toHaveText('477,415원');
  await expect(page.locator('.schedule tbody tr')).toHaveCount(360);
  await expect(page.locator('.schedule tbody tr').last()).toContainText('0원');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
