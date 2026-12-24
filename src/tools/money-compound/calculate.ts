import { isFail, type Fail } from '../../lib/fail';
import { growth, readMoney, type MoneyInput } from '../../lib/money';
import { mul, rat, round } from '../../lib/number';

export function calculate(input: MoneyInput): { interest: bigint; total: bigint } | Fail {
  const v = readMoney(input);
  if (isFail(v)) return v;
  const total = round(mul(rat(v.principal), growth(v.monthly, v.months)));
  return { total, interest: total - v.principal };
}
