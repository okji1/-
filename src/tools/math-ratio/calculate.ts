import { fail, isFail, type Fail } from '../../lib/fail';
import { div, mul, readNumber, type Rat } from '../../lib/number';

export function calculate(v: { a: string; b: string; c: string }): { x: Rat } | Fail {
  const a = readNumber(v.a, 'a', 'A 값');
  if (isFail(a)) return a;
  if (a.n === 0n) return fail('ZERO', 'A가 0이면 비례식을 풀 수 없어요. 0이 아닌 값을 넣어 주세요.', 'a');
  const b = readNumber(v.b, 'b', 'B 값');
  if (isFail(b)) return b;
  const c = readNumber(v.c, 'c', 'C 값');
  if (isFail(c)) return c;
  return { x: div(mul(b, c), a) };
}
