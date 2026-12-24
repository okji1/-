import { fail, type Fail } from '../../lib/fail';
import { checkCapacity } from '../../lib/qr';

function wellFormed(text: string): boolean {
  try {
    return encodeURIComponent(text) !== '';
  } catch {
    return false;
  }
}

export function calculate({ text }: { text: string }): { payload: string } | Fail {
  if (!text.trim()) return fail('EMPTY', 'QR에 담을 글을 입력해 주세요.', 'text');
  if (!wellFormed(text)) return fail('UNICODE', '깨진 글자가 섞여 있어요. 원래 글에서 다시 복사해 주세요.', 'text');
  return checkCapacity(text, 'text') ?? { payload: text };
}
