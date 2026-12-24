import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (text: string, mode = 'encode') => calculate({ text, mode });
it('abc는 YWJj', () => {
  expect(run('abc')).toEqual({ text: 'YWJj' });
  expect(run('YWJj', 'decode')).toEqual({ text: 'abc' });
});
it('한글, 이모지, 긴 글을 왕복한다', () => {
  for (const s of ['안녕 👋', 'a', '\ufeff가', '가나다'.repeat(20_000)]) expect(run((run(s) as { text: string }).text, 'decode')).toEqual({ text: s });
});
it('비정상 패딩, 문자, UTF-8은 거부', () => {
  for (const bad of ['YWJ', 'YQ=', 'YR==', 'YQ==YQ==']) expect(['PADDING', 'ALPHABET']).toContain((run(bad, 'decode') as { error: string }).error);
  expect(run('YW-_', 'decode')).toMatchObject({ error: 'ALPHABET' });
  expect(run('/w==', 'decode')).toMatchObject({ error: 'UTF8' });
});
