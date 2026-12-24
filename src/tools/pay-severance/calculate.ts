import { afterMonths, formatDate, fullMonths, readDate } from '../../lib/date';
import { fail, isFail, type Fail } from '../../lib/fail';
import { add, compare, div, mul, rat, readNumber, round, type Rat } from '../../lib/number';

export interface Severance {
  days: number;
  /** 평균임금을 구하는 기간 */
  from: number;
  to: number;
  span: number;
  average: Rat;
  usedOrdinary: boolean;
  amount: bigint;
}
export interface SeveranceInput { start: string; last: string; wages: string; bonus: string; leave: string; ordinary: string }

/** 퇴직일(마지막 근무일 다음 날) 바로 앞 3개월의 첫날. 같은 날짜가 없는 달은 말일로 한다. */
function threeMonthsBefore(retired: number): number {
  const [y, m, d] = formatDate(retired).split('-').map(Number) as [number, number, number];
  const lastDay = new Date(Date.UTC(y, m - 3, 0)).getUTCDate();
  return Date.UTC(y, m - 4, Math.min(d, lastDay)) / 86_400_000;
}

export function calculate(v: SeveranceInput): Severance | Fail {
  const start = readDate(v.start, 'start', '입사일');
  if (isFail(start)) return start;
  const last = readDate(v.last, 'last', '마지막 근무일');
  if (isFail(last)) return last;
  if (last < start) return fail('ORDER', '마지막 근무일이 입사일보다 빨라요. 두 날짜를 확인해 주세요.', 'last');
  const retired = last + 1;
  if (fullMonths(start, retired) < 12) return fail('SHORT', `계속 일한 기간이 1년이 되어야 퇴직금이 생겨요. ${formatDate(afterMonths(start, 12) - 1)}까지 일하면 1년입니다.`, 'last');

  const won = (raw: string, field: string, label: string) => readNumber(raw.trim() || '0', field, label, { integer: true, min: 0, max: 10_000_000_000 });
  const wages = readNumber(v.wages, 'wages', '3개월 임금', { integer: true, min: 1, max: 10_000_000_000 });
  if (isFail(wages)) return wages;
  const bonus = won(v.bonus, 'bonus', '연간 상여금');
  if (isFail(bonus)) return bonus;
  const leave = won(v.leave, 'leave', '연차수당');
  if (isFail(leave)) return leave;
  const ordinary = won(v.ordinary, 'ordinary', '1일 통상임금');
  if (isFail(ordinary)) return ordinary;

  const from = threeMonthsBefore(retired);
  const span = retired - from;
  // 1년치 상여금과 연차수당은 3개월분(3/12)만 넣는다.
  const average = div(add(wages, div(add(bonus, leave), rat(4))), rat(span));
  const usedOrdinary = compare(ordinary, average) > 0;
  const days = retired - start;
  const amount = round(div(mul(mul(usedOrdinary ? ordinary : average, rat(30)), rat(days)), rat(365)));
  return { days, from, to: last, span, average, usedOrdinary, amount };
}
