import { isFail, type Fail } from '../../lib/fail';
import { div, mul, rat, readNumber, type Rat } from '../../lib/number';

const WEEKS = 52;

export interface PerSecond {
  /** 일하는 시간만 셌을 때 */
  second: Rat;
  minute: Rat;
  hour: Rat;
  day: Rat;
  /** 자는 시간과 쉬는 날까지 1년 365일을 모두 셌을 때 */
  always: Rat;
}

/** 세전 연봉을 주 근무일 × 하루 근무시간 × 52주로 나눈다. */
export function calculate(v: { salary: string; days: string; hours: string }): PerSecond | Fail {
  const salary = readNumber(v.salary, 'salary', '연봉', { integer: true, min: 1, max: 1_000_000_000_000 });
  if (isFail(salary)) return salary;
  const days = readNumber(v.days, 'days', '한 주 근무일', { min: 1, max: 7 });
  if (isFail(days)) return days;
  const hours = readNumber(v.hours, 'hours', '하루 근무시간', { min: 1, max: 24 });
  if (isFail(hours)) return hours;
  const day = div(salary, mul(days, rat(WEEKS)));
  const hour = div(day, hours);
  return { day, hour, minute: div(hour, rat(60)), second: div(hour, rat(3600)), always: div(salary, rat(365 * 24 * 3600)) };
}

/** 45초, 31분 12초, 2시간 5분 */
export function duration(seconds: number): string {
  const s = Math.floor(seconds);
  if (s < 60) return `${s}초`;
  if (s < 3600) return `${Math.floor(s / 60)}분 ${s % 60}초`;
  return `${Math.floor(s / 3600).toLocaleString('ko-KR')}시간 ${Math.floor((s % 3600) / 60)}분`;
}
