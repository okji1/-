import { fail, isFail, type Fail } from '../../lib/fail';
import { readNumber } from '../../lib/number';

export interface Box { x: number; y: number; width: number; height: number }

export function calculate(v: { sourceWidth: number; sourceHeight: number; x: string; y: string; width: string; height: string }): Box | Fail {
  const box = {} as Box;
  for (const [key, label, min] of [['x', '왼쪽에서', 0], ['y', '위에서', 0], ['width', '자를 폭', 1], ['height', '자를 높이', 1]] as const) {
    const value = readNumber(v[key], key, label, { integer: true, min });
    if (isFail(value)) return value;
    box[key] = Number(value.n / value.d);
  }
  if (box.x + box.width > v.sourceWidth) return fail('OUTSIDE', `사진 폭 ${v.sourceWidth}px를 벗어나요. 시작 위치나 폭을 줄여 주세요.`, 'width');
  if (box.y + box.height > v.sourceHeight) return fail('OUTSIDE', `사진 높이 ${v.sourceHeight}px를 벗어나요. 시작 위치나 높이를 줄여 주세요.`, 'height');
  return box;
}
