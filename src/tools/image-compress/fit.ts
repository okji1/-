import { fail, isFail, type Fail } from '../../lib/fail';
import { readNumber } from '../../lib/number';

/** 이보다 낮추면 글자와 얼굴 주변이 눈에 띄게 지저분해져, 가로세로를 줄이는 편이 낫다. */
const FLOOR = 60;
const TOP = 92;
/** 가로세로를 줄일 때 기준으로 삼는 품질 */
const SHRINK_AT = 75;

/** 1KB를 1,000바이트로 본다. 1,024로 세는 곳에서도 제한을 넘지 않는다. */
export function readTarget({ target, unit }: { target: string; unit: string }): { bytes: number; label: string } | Fail {
  const value = readNumber(target, 'target', '목표 용량', { min: 0 });
  if (isFail(value)) return value;
  const size = Number(value.n) / Number(value.d);
  const bytes = Math.floor(size * (unit === 'MB' ? 1_000_000 : 1000));
  if (bytes < 5000) return fail('RANGE', '목표 용량은 5KB부터 넣을 수 있어요.', 'target');
  if (bytes > 15_000_000) return fail('RANGE', '목표 용량은 15MB까지 넣을 수 있어요.', 'target');
  return { bytes, label: `${size}${unit}` };
}

interface Sized { size: number }
export type Encode<T extends Sized> = (width: number, height: number, quality: number) => Promise<T | Fail>;
export interface Fitted<T> {
  made: T;
  width: number;
  height: number;
  /** 1~100 */
  quality: number;
  met: boolean;
}

/** 목표 이하에서 가장 좋은 품질을 찾는다. shrink면 품질을 지나치게 낮추는 대신 가로세로를 줄인다. */
export async function fit<T extends Sized>({ width, height, bytes, shrink }: { width: number; height: number; bytes: number; shrink: boolean }, encode: Encode<T>): Promise<Fitted<T> | Fail> {
  /** low의 결과가 이미 목표 이하일 때, high까지 올리며 목표를 지키는 가장 높은 품질을 고른다. */
  async function best(w: number, h: number, low: number, high: number, start: T): Promise<Fitted<T> | Fail> {
    let found = { made: start, width: w, height: h, quality: low, met: true };
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      const made = await encode(w, h, middle);
      if (isFail(made)) return made;
      if (made.size <= bytes) {
        found = { ...found, made, quality: middle };
        low = middle;
      } else high = middle - 1;
    }
    return found;
  }

  const first = await encode(width, height, FLOOR);
  if (isFail(first)) return first;
  if (first.size <= bytes) return best(width, height, FLOOR, TOP, first);

  if (!shrink) {
    const last = await encode(width, height, 1);
    if (isFail(last)) return last;
    return last.size <= bytes ? best(width, height, 1, FLOOR - 1, last) : { made: last, width, height, quality: 1, met: false };
  }

  // 용량은 대체로 픽셀 수에 비례한다. 어림한 크기에서 시작해 들어맞을 때까지 조금씩 줄인다.
  let scale = Math.min(0.95, Math.sqrt(bytes / first.size) * 0.95);
  for (let i = 0; i < 12; i++) {
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const made = await encode(w, h, SHRINK_AT);
    if (isFail(made)) return made;
    if (made.size <= bytes) return best(w, h, SHRINK_AT, TOP, made);
    if (w === 1 && h === 1) return { made, width: w, height: h, quality: SHRINK_AT, met: false };
    scale *= Math.min(0.95, Math.sqrt(bytes / made.size) * 0.97);
  }
  return fail('FIT', '이 사진은 목표 용량에 맞추지 못했어요. 목표를 조금 올려 주세요.', 'target');
}
