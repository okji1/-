import { afterMonths, fullMonths, readDate } from '../../lib/date';
import { fail, isFail, type Fail } from '../../lib/fail';

/** 근속 n년을 채운 날 생기는 연차. 3년째부터 2년마다 하루씩 늘고 25일이 끝이다. */
export const yearlyDays = (years: number) => Math.min(25, 15 + Math.floor((years - 1) / 2));

export interface Leave {
  months: number;
  years: number;
  /** 이번에 쓸 수 있는 연차. 1년 미만이면 지금까지 매달 생긴 날수 */
  days: number;
  /** 입사 첫해에 매달 생긴 날수 */
  firstYear: number;
  next: { on: number; days: number };
}

export function calculate(v: { start: string; base: string }): Leave | Fail {
  const start = readDate(v.start, 'start', '입사일');
  if (isFail(start)) return start;
  const base = readDate(v.base, 'base', '기준일');
  if (isFail(base)) return base;
  if (base < start) return fail('ORDER', '기준일이 입사일보다 빨라요. 두 날짜를 확인해 주세요.', 'base');
  const months = fullMonths(start, base);
  const years = Math.floor(months / 12);
  const firstYear = Math.min(11, months);
  const next = months < 11 ? { on: afterMonths(start, months + 1), days: 1 } : { on: afterMonths(start, (years + 1) * 12), days: yearlyDays(years + 1) };
  return { months, years, days: years ? yearlyDays(years) : firstYear, firstYear, next };
}
