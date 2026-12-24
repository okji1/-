import { isFail, type Fail } from '../../lib/fail';
import { div, mul, rat, readNumber, type Rat } from '../../lib/number';

const PYEONG = rat(3025, 10000);

export function calculate({ mode, value }: { mode: string; value: string }): { value: Rat } | Fail {
  const area = readNumber(value, 'value', '넓이', { min: 0 });
  if (isFail(area)) return area;
  return { value: mode === 'to-meter' ? div(area, PYEONG) : mul(area, PYEONG) };
}
