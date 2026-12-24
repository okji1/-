import { expect, it } from 'vitest';
import { calculate } from './calculate';
import { makeBelow, shuffle } from '../../lib/random';
it('A, B, C가 한 번씩 나온다', () => {
  const r = calculate({ names: 'A\nB\nC' });
  expect('order' in r && [...r.order].sort()).toEqual(['A', 'B', 'C']);
  expect(calculate({ names: 'A' })).toMatchObject({ error: 'FEW' });
});
it('가능한 선택을 모두 펼치면 순열이 정확히 한 번씩 나온다', () => {
  const seen = new Map<string, number>();
  for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 2; c++) {
    const picks = [a, b, c];
    const key = shuffle(['1', '2', '3', '4'], () => picks.shift()!).join('');
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  expect(seen.size).toBe(24);
  expect(new Set(seen.values())).toEqual(new Set([1]));
});
it('치우침을 만드는 난수는 버리고 다시 뽑는다', () => {
  const source = [2 ** 32 - 1, 2 ** 32 - 6, 2 ** 32 - 7];
  expect(makeBelow(() => source.shift()!)(10)).toBe(9);
  expect(source).toHaveLength(0);
});
