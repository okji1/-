import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (min: string, max: string, count: string) => calculate({ min, max, count });
it('1~3에서 세 개면 1, 2, 3', () => {
  const r = run('1', '3', '3');
  expect('numbers' in r && [...r.numbers].sort()).toEqual([1, 2, 3]);
});
it('범위 폭과 개수를 검사한다', () => {
  expect(run('1', '100000', '1')).toHaveProperty('numbers');
  expect(run('0', '100000', '1')).toMatchObject({ error: 'WIDTH' });
  expect(run('1', '3', '4')).toMatchObject({ error: 'RANGE', field: 'count' });
  expect(run('3', '1', '1')).toMatchObject({ error: 'ORDER' });
  expect(run('-2', '-2', '1')).toEqual({ numbers: [-2] });
});
