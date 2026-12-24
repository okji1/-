import { isPayYear, RATES } from '../../data/pay-rates';
import { fail, isFail, type Fail } from '../../lib/fail';
import { compare, div, mul, rat, readNumber, round, add, type Rat } from '../../lib/number';

export interface Allowance {
  eligible: boolean;
  /** 주휴로 인정되는 시간 */
  hours: Rat;
  allowance: bigint;
  weekly: bigint;
  monthlyHours: bigint;
  monthly: bigint;
  minimumWage: number;
  belowMinimum: boolean;
}

/** 한 달 평균 주 수. 365일 ÷ 7일 ÷ 12개월 */
const WEEKS = rat(365, 84);

export function calculate(v: { wage: string; hours: string; year: string }): Allowance | Fail {
  const wage = readNumber(v.wage, 'wage', '시급', { integer: true, min: 1, max: 10_000_000 });
  if (isFail(wage)) return wage;
  const hours = readNumber(v.hours, 'hours', '주 소정근로시간', { positive: true });
  if (isFail(hours)) return hours;
  if (compare(hours, rat(40)) > 0) return fail('RANGE', '주 소정근로시간은 40시간까지예요. 넘는 시간은 연장근로이니 빼고 넣어 주세요.', 'hours');
  if (!isPayYear(v.year)) return fail('YEAR', '적용 연도를 골라 주세요.', 'year');
  const eligible = compare(hours, rat(15)) >= 0;
  // 주 40시간이면 8시간, 짧으면 그 비율만큼
  const holiday = eligible ? div(hours, rat(5)) : rat(0);
  const paid = add(hours, holiday);
  const monthlyHours = round(mul(paid, WEEKS));
  const { minimumWage } = RATES[v.year];
  return {
    eligible,
    hours: holiday,
    allowance: round(mul(wage, holiday)),
    weekly: round(mul(wage, paid)),
    monthlyHours,
    monthly: round(mul(wage, rat(monthlyHours))),
    minimumWage,
    belowMinimum: compare(wage, rat(minimumWage)) < 0,
  };
}
