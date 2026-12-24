import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (value: string, from: string) => calculate({ value, from });
it('FF는 255', () => expect(run('FF', '16')).toEqual({ results: { 2: '11111111', 8: '377', 10: '255', 16: 'FF' } }));
it('음수와 큰 수를 정확히 바꾼다', () => {
  expect(run('-ff', '16')).toMatchObject({ results: { 10: '-255' } });
  expect(run('-0', '10')).toMatchObject({ results: { 10: '0' } });
  expect(run('123456789012345678901234567890', '10')).toMatchObject({ results: { 16: '18EE90FF6C373E0EE4E3F0AD2' } });
});
it('진법 밖 문자는 거부', () => {
  for (const [v, r] of [['102', '2'], ['8', '8'], ['1.5', '10'], ['0xFF', '16'], ['G', '16'], ['--1', '10'], ['-', '10']] as const) expect(run(v, r)).toMatchObject({ error: 'DIGIT' });
  expect(run('1'.repeat(4097), '2')).toMatchObject({ error: 'LIMIT' });
});
