import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (principal: string, rate: string, months: string) => calculate({ principal, rate, months });
it('100만원 12% 2개월은 1020100원', () => expect(run('1000000', '12', '2')).toEqual({ total: 1020100n, interest: 20100n }));
it('0%와 최대 기간', () => {
  expect(run('1000', '0', '600')).toEqual({ total: 1000n, interest: 0n });
  const r = run('1000000', '3.75', '600');
  if ('error' in r) throw new Error();
  expect(Number(r.total)).toBeCloseTo(1_000_000 * (1 + 3.75 / 1200) ** 600, -1);
});
it('기간 0은 거부', () => expect(run('1000', '1', '0')).toMatchObject({ error: 'RANGE' }));
