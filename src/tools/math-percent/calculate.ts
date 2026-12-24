import { fail, isFail, type Fail } from '../../lib/fail';
import { div, mul, rat, readNumber, sub, type Rat } from '../../lib/number';

/** ratio: B는 A의 몇 %, change: A에서 B로 몇 % 변했나, part: A의 p%는 얼마 */
export function calculate({ mode, a, b, p }: { mode: string; a: string; b: string; p: string }): { value: Rat } | Fail {
  const base = readNumber(a, 'a', '기준 값 A');
  if (isFail(base)) return base;
  if (mode === 'part') {
    const percent = readNumber(p, 'p', '퍼센트');
    return isFail(percent) ? percent : { value: div(mul(base, percent), rat(100)) };
  }
  if (base.n <= 0n) return fail('POSITIVE', '비율과 증감률의 기준 값 A는 0보다 커야 해요.', 'a');
  const other = readNumber(b, 'b', '비교 값 B');
  if (isFail(other)) return other;
  return { value: div(mul(mode === 'change' ? sub(other, base) : other, rat(100)), base) };
}
