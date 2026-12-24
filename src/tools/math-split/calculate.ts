import { isFail, type Fail } from '../../lib/fail';
import { readNumber } from '../../lib/number';

/** extra명은 share+1원, 나머지는 share원을 낸다. */
export function calculate({ total, people }: { total: string; people: string }): { share: bigint; extra: number; people: number } | Fail {
  const amount = readNumber(total, 'total', '총금액', { integer: true, min: 0 });
  if (isFail(amount)) return amount;
  const count = readNumber(people, 'people', '인원', { integer: true, min: 1, max: 10000 });
  if (isFail(count)) return count;
  const n = count.n / count.d;
  const sum = amount.n / amount.d;
  return { share: sum / n, extra: Number(sum % n), people: Number(n) };
}
