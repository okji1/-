import { isFail, type Fail } from '../../lib/fail';
import { checkSize, MAX_SIDE } from '../../lib/image-file';
import { readNumber } from '../../lib/number';

export function calculate(v: { width: number; height: number; side: string; size: string }): { width: number; height: number } | Fail {
  const value = readNumber(v.size, 'size', '길이', { integer: true, min: 1, max: MAX_SIDE });
  if (isFail(value)) return value;
  const size = Number(value.n / value.d);
  const [fixed, other] = v.side === 'height' ? [v.height, v.width] : [v.width, v.height];
  const scaled = Math.max(1, Math.round((other * size) / fixed));
  const [width, height] = v.side === 'height' ? [scaled, size] : [size, scaled];
  return checkSize(width, height, 'size') ?? { width, height };
}
