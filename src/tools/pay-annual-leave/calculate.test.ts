import { expect, it } from 'vitest';
import { afterMonths, formatDate, fullMonths, parseDate } from '../../lib/date';
import { calculate, yearlyDays } from './calculate';
const at = (start: string, base: string) => {
  const r = calculate({ start, base });
  return 'error' in r ? r.error : [r.years, r.days, formatDate(r.next.on), r.next.days];
};

it('첫해에는 매달 하루씩 11일까지 생긴다', () => {
  expect(at('2026-01-15', '2026-02-14')).toEqual([0, 0, '2026-02-15', 1]);
  expect(at('2026-01-15', '2026-02-15')).toEqual([0, 1, '2026-03-15', 1]);
  expect(at('2026-01-15', '2026-12-15')).toEqual([0, 11, '2027-01-15', 15]);
  expect(at('2026-01-15', '2027-01-14')).toEqual([0, 11, '2027-01-15', 15]);
});
it('1년을 채운 날 15일, 3년에 16일, 21년부터 25일', () => {
  expect(at('2026-01-15', '2027-01-15')).toEqual([1, 15, '2028-01-15', 15]);
  expect([1, 2, 3, 4, 5, 21, 22, 40].map(yearlyDays)).toEqual([15, 15, 16, 16, 17, 25, 25, 25]);
});
it('31일 입사는 해당 날짜가 없는 달을 다음 달 1일에 채운다', () => {
  expect(at('2026-01-31', '2026-02-28')).toEqual([0, 0, '2026-03-01', 1]);
  expect(at('2026-01-31', '2026-03-01')).toEqual([0, 1, '2026-03-31', 1]);
});
it('두 달 계산 함수가 항상 짝이 맞는다', () => {
  for (const s of ['2024-01-31', '2024-02-29', '2025-08-30', '2026-12-31']) {
    const start = parseDate(s)!;
    for (let n = 1; n <= 40; n++) {
      const day = afterMonths(start, n);
      expect([fullMonths(start, day - 1), fullMonths(start, day)], `${s} ${n}`).toEqual([n - 1, n]);
    }
  }
});
it('기준일이 입사일보다 빠르면 거부한다', () => expect(at('2026-01-15', '2026-01-14')).toBe('ORDER'));
