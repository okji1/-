import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (principal: string, rate: string, months: string) => calculate({ principal, rate, months });
it('120만원 5% 6개월은 이자 3만원', () => expect(run('1200000', '5', '6')).toEqual({ interest: 30000n, total: 1230000n }));
it('음수 금리, 0원, 601개월은 거부', () => {
  expect(run('1200000', '-1', '6')).toMatchObject({ error: 'RANGE', field: 'rate' });
  expect(run('0', '5', '6')).toMatchObject({ error: 'RANGE', field: 'principal' });
  expect(run('1000000000001', '5', '6')).toMatchObject({ error: 'RANGE' });
  expect(run('1000', '5', '601')).toMatchObject({ error: 'RANGE', field: 'months' });
  expect(run('1000', '5', '1.5')).toMatchObject({ error: 'INTEGER' });
  expect(run('1000000000000', '100', '600')).toMatchObject({ interest: 50000000000000n });
});
