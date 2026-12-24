import { fail, isFail, type Fail } from '../../lib/fail';
import { byteLength, readText, toLf } from '../../lib/text';

const MAX_OUTPUT = 8 * 1024 * 1024;

export function calculate({ text: raw, find, to }: { text: string; find: string; to: string }): { text: string; count: number } | Fail {
  const text = readText(raw);
  if (isFail(text)) return text;
  if (find === '') return fail('INCOMPLETE', '찾을 문자를 입력해 주세요.', 'find');
  const parts = text.split(toLf(find));
  const count = parts.length - 1;
  if (count * byteLength(to) > MAX_OUTPUT) return fail('LIMIT', '바꾼 결과가 너무 커요. 글을 나눠 주세요.', 'text');
  return { text: parts.join(toLf(to)), count };
}
