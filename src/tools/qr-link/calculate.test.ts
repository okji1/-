import { expect, it } from 'vitest';
import { calculate } from './calculate';
import { qrMatrix } from '../../lib/qr';
import { scan } from '../../../tests/unit/scan';
it('https://example.org/를 다시 스캔하면 일치한다', async () => {
  const r = calculate({ url: ' https://example.org/ ' });
  if ('error' in r) throw new Error();
  expect(await scan(r.payload)).toBe('https://example.org/');
});
it('여백은 사방 4모듈이다', async () => {
  const m = await qrMatrix('https://example.org/');
  for (let i = 0; i < 4; i++) expect(m[i]!.some(Boolean) || m.at(-1 - i)!.some(Boolean) || m.some((row) => row[i] || row.at(-1 - i))).toBe(false);
  expect(m[4]![4]).toBe(true);
});
it('사용자정보, 상대 주소, 다른 프로토콜은 거부', () => {
  expect(calculate({ url: 'https://user:pw@example.org/' })).toMatchObject({ error: 'CREDENTIALS' });
  for (const url of ['example.org', '//example.org', 'javascript:alert(1)', 'ftp://example.org', 'https://', 'https://a b.com']) expect(calculate({ url })).toMatchObject({ error: 'FORMAT' });
  expect(calculate({ url: `https://example.org/${'a'.repeat(1000)}` })).toMatchObject({ error: 'CAPACITY' });
});
