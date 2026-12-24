import { fail, isFail, type Fail } from '../../lib/fail';
import { add, compare, mul, rat, readNumber, round, type Rat } from '../../lib/number';

export interface OvertimeInput { wage: string; overtime: string; night: string; holiday: string; holidayOver: string }
export interface Overtime { overtime: bigint; night: bigint; holiday: bigint; holidayOver: bigint; total: bigint }

/** 연장 1.5배, 휴일 8시간까지 1.5배, 넘으면 2배. 야간은 다른 임금에 0.5배를 더한다. */
export function calculate(v: OvertimeInput): Overtime | Fail {
  const wage = readNumber(v.wage, 'wage', '통상시급', { integer: true, min: 1, max: 10_000_000 });
  if (isFail(wage)) return wage;
  const parts = [
    ['overtime', '연장근로', rat(3, 2)],
    ['night', '야간근로', rat(1, 2)],
    ['holiday', '휴일근로', rat(3, 2)],
    ['holidayOver', '휴일 8시간 초과분', rat(2)],
  ] as const;
  const out: Record<string, bigint> = {};
  let hours: Rat = rat(0);
  for (const [field, label, times] of parts) {
    const value = readNumber(v[field].trim() || '0', field, label, { min: 0, max: 400 });
    if (isFail(value)) return value;
    hours = add(hours, value);
    out[field] = round(mul(mul(wage, value), times));
  }
  if (compare(hours, rat(0)) === 0) return fail('INCOMPLETE', '연장, 야간, 휴일 가운데 하나 이상 시간을 넣어 주세요.', 'overtime');
  const { overtime, night, holiday, holidayOver } = out as unknown as Omit<Overtime, 'total'>;
  return { overtime, night, holiday, holidayOver, total: overtime + night + holiday + holidayOver };
}
