import { expect, it } from 'vitest';
import { calculate } from './calculate';
it('A, B 중 2명이면 둘 다', () => {
  const r = calculate({ names: ' A \n\nB', count: '2' });
  expect('winners' in r && [...r.winners].sort()).toEqual(['A', 'B']);
});
it('중복 없이 뽑고, 인원을 넘기거나 동명이면 거부', () => {
  const names = Array.from({ length: 1000 }, (_, i) => `n${i}`).join('\n');
  const r = calculate({ names, count: '500' });
  expect('winners' in r && new Set(r.winners).size).toBe(500);
  expect(calculate({ names: 'A\nB', count: '3' })).toMatchObject({ error: 'RANGE' });
  expect(calculate({ names: 'A\n A ', count: '1' })).toMatchObject({ error: 'DUPLICATE' });
  expect(calculate({ names: `${names}\nx`, count: '1' })).toMatchObject({ error: 'LIMIT' });
  expect(calculate({ names: ' ', count: '1' })).toMatchObject({ error: 'EMPTY' });
});
