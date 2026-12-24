import { isFail, type Fail } from '../../lib/fail';
import { readMoney, type MoneyInput } from '../../lib/money';
import { mul, rat, round } from '../../lib/number';

export function calculate(input: MoneyInput): { interest: bigint; total: bigint } | Fail {
  const v = readMoney(input);
  if (isFail(v)) return v;
  const interest = round(mul(mul(rat(v.principal), v.monthly), rat(v.months)));
  return { interest, total: v.principal + interest };
}
