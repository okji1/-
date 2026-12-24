import { expect, it } from 'vitest';
import { formatDate } from '../../lib/date';
import { format } from '../../lib/number';
import { calculate } from './calculate';
const base = { start: '2014-10-02', last: '2017-09-15', wages: '7080000', bonus: '4000000', leave: '300000', ordinary: '' };

it('3개월 임금에 상여금과 연차수당의 3/12을 더해 평균임금을 구한다', () => {
  const r = calculate(base);
  if ('error' in r) throw new Error(r.message);
  expect([r.days, r.span, formatDate(r.from), formatDate(r.to)]).toEqual([1080, 92, '2017-06-16', '2017-09-15']);
  // (7,080,000 + 1,000,000 + 75,000) ÷ 92 = 88,641.304…
  expect(format(r.average, 2)).toBe('88,641.3');
  expect(r.amount).toBe(BigInt(Math.round(((8_155_000 / 92) * 30 * 1080) / 365)));
});
it('통상임금이 더 크면 통상임금으로 계산한다', () => {
  expect(calculate({ ...base, ordinary: '100000' })).toMatchObject({ usedOrdinary: true, amount: 8_876_712n });
  expect(calculate({ ...base, ordinary: '80000' })).toMatchObject({ usedOrdinary: false });
});
it('딱 1년은 되고 하루 모자라면 안 된다', () => {
  const year = { ...base, start: '2025-03-01', wages: '9000000', bonus: '', leave: '' };
  expect(calculate({ ...year, last: '2026-02-28' })).toMatchObject({ days: 365 });
  expect(calculate({ ...year, last: '2026-02-27' })).toMatchObject({ error: 'SHORT', message: expect.stringContaining('2026-02-28') });
});
it('같은 날짜가 없는 달은 말일부터 센다', () => {
  const r = calculate({ ...base, last: '2027-05-30', start: '2020-01-01' });
  expect('from' in r && formatDate(r.from)).toBe('2027-02-28');
});
it('순서가 바뀐 날짜와 빈 임금을 거부한다', () => {
  expect(calculate({ ...base, last: '2014-10-01' })).toMatchObject({ error: 'ORDER' });
  expect(calculate({ ...base, wages: '' })).toMatchObject({ error: 'INCOMPLETE', field: 'wages' });
});
