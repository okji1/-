import { fail, isFail, type Fail } from '../../lib/fail';
import { byteLength, readText, toLf } from '../../lib/text';

const MAX_OUTPUT = 8 * 1024 * 1024;

export function calculate({ text: raw, mode, separator }: { text: string; mode: string; separator: string }): { text: string; count: number } | Fail {
  const text = readText(raw);
  if (isFail(text)) return text;
  const mark = toLf(separator);
  if (mark === '') return fail('INCOMPLETE', '구분자를 입력해 주세요.', 'custom');
  const [from, to] = mode === 'split' ? [mark, '\n'] : ['\n', mark];
  const parts = text.split(from);
  if ((parts.length - 1) * byteLength(to) > MAX_OUTPUT) return fail('LIMIT', '바꾼 결과가 너무 커요. 글을 나눠 주세요.', 'text');
  return { text: parts.join(to), count: parts.length - 1 };
}
