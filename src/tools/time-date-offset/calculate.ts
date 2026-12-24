import { inRange, readDate } from '../../lib/date';
import { fail, isFail, type Fail } from '../../lib/fail';
import { readNumber } from '../../lib/number';

export type OffsetMode = 'add' | 'subtract' | 'anniversary';

export function calculate({ base, mode, count }: { base: string; mode: string; count: string }): { day: number } | Fail {
  const from = readDate(base, 'base', '기준일');
  if (isFail(from)) return from;
  const anniversary = mode === 'anniversary';
  const n = readNumber(count, 'count', '일수', { integer: true, min: anniversary ? 1 : 0, max: 100000 });
  if (isFail(n)) return n;
  const amount = Number(n.n / n.d);
  // 기념일은 시작한 날이 1일째라서 하루를 뺀다.
  const day = from + (mode === 'subtract' ? -amount : anniversary ? amount - 1 : amount);
  return inRange(day) ? { day } : fail('OUT_OF_RANGE', '결과가 1900년부터 2100년을 벗어나요. 일수를 줄여 주세요.', 'count');
}
