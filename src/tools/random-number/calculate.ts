import { fail, isFail, type Fail } from '../../lib/fail';
import { readNumber } from '../../lib/number';
import { secureBelow, shuffle, type Below } from '../../lib/random';

const MAX_WIDTH = 100_000;
const EDGE = 1_000_000_000_000;

export function calculate(v: { min: string; max: string; count: string }, below: Below = secureBelow): { numbers: number[] } | Fail {
  const low = readNumber(v.min, 'min', '가장 작은 수', { integer: true, min: -EDGE, max: EDGE });
  if (isFail(low)) return low;
  const high = readNumber(v.max, 'max', '가장 큰 수', { integer: true, min: -EDGE, max: EDGE });
  if (isFail(high)) return high;
  const from = Number(low.n / low.d);
  const width = Number(high.n / high.d) - from + 1;
  if (width < 1) return fail('ORDER', '가장 큰 수가 가장 작은 수보다 작아요. 두 값을 확인해 주세요.', 'max');
  if (width > MAX_WIDTH) return fail('WIDTH', '범위에 정수가 100,000개까지 들어갈 수 있어요. 범위를 좁혀 주세요.', 'max');
  const count = readNumber(v.count, 'count', '뽑을 개수', { integer: true, min: 1, max: width });
  if (isFail(count)) return count;
  return { numbers: shuffle(Array.from({ length: width }, (_, i) => from + i), below, Number(count.n / count.d)) };
}
