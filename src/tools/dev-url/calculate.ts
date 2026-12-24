import { fail, isFail, type Fail } from '../../lib/fail';
import { readText } from '../../lib/text';

export function calculate({ text: raw, mode }: { text: string; mode: string }): { text: string } | Fail {
  const text = readText(raw);
  if (isFail(text)) return text;
  try {
    return { text: mode === 'decode' ? decodeURIComponent(text) : encodeURIComponent(text) };
  } catch {
    return mode === 'decode'
      ? fail('PERCENT', '% 뒤의 값이 잘못됐어요. %EA%B0%80처럼 두 자리 16진수가 이어지는지 확인해 주세요.', 'text')
      : fail('UNICODE', '깨진 글자가 섞여 있어요. 원래 글에서 다시 복사해 주세요.', 'text');
  }
}
