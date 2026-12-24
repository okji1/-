import { isFail, type Fail } from '../../lib/fail';
import { readNumber } from '../../lib/number';

/** 1~100 품질을 브라우저가 쓰는 0.01~1로 바꾼다. */
export function calculate({ quality }: { quality: string }): { quality: number } | Fail {
  const value = readNumber(quality, 'quality', '품질', { integer: true, min: 1, max: 100 });
  return isFail(value) ? value : { quality: Number(value.n / value.d) / 100 };
}
