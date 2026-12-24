import { expect, it } from 'vitest';
import { calculate } from './calculate';
import { won } from '../../lib/number';
const base = { priceA: '3000', amountA: '500', unitA: 'g', priceB: '5500', amountB: '1', unitB: 'kg' };
it('500g 3000원은 100g당 600원', () => {
  const r = calculate(base);
  if ('error' in r) throw new Error();
  expect([won(r.a), won(r.b), r.cheaper, r.per]).toEqual(['600원', '550원', 'B', '100g']);
});
it('반올림 전 값으로 비교한다', () => {
  expect(calculate({ ...base, priceA: '1000', amountA: '300', priceB: '999', amountB: '300', unitB: 'g' })).toMatchObject({ cheaper: 'B' });
  expect(calculate({ ...base, priceB: '6000' })).toMatchObject({ cheaper: null });
});
it('질량과 부피 혼합, 양 0은 거부', () => {
  expect(calculate({ ...base, unitB: 'L' })).toMatchObject({ error: 'MIXED' });
  expect(calculate({ ...base, amountA: '0' })).toMatchObject({ error: 'POSITIVE', field: 'amountA' });
});
