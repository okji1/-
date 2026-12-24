import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (price: string, rate: string, coupon = '') => calculate({ price, rate, coupon });
it('10000원 20% 할인에 쿠폰 500원이면 7500원', () => expect(run('10000', '20', '500')).toEqual({ pay: 7500n, saved: 2500n }));
it('0원 아래로 내려가지 않고, 원 단위로 반올림', () => {
  expect(run('1000', '50', '600')).toEqual({ pay: 0n, saved: 1000n });
  expect(run('999', '50')).toEqual({ pay: 500n, saved: 499n });
});
it('할인율 0~100, 음수 거부', () => {
  expect(run('1000', '101')).toMatchObject({ error: 'RANGE', field: 'rate' });
  expect(run('-1', '10')).toMatchObject({ error: 'RANGE', field: 'price' });
  expect(run('1000', '')).toMatchObject({ error: 'INCOMPLETE', field: 'rate' });
});
