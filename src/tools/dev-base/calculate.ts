import { fail, type Fail } from '../../lib/fail';

export const RADIXES = [2, 8, 10, 16] as const;
const DIGITS: Record<string, RegExp> = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^\d+$/, 16: /^[0-9a-f]+$/i };
const PREFIX: Record<string, string> = { 2: '0b', 8: '0o', 10: '', 16: '0x' };
const MAX_DIGITS = 4096;

export function calculate({ value, from }: { value: string; from: string }): { results: Record<number, string> } | Fail {
  const text = value.trim();
  if (!text) return fail('INCOMPLETE', '바꿀 수를 입력해 주세요.', 'value');
  const negative = text.startsWith('-');
  const digits = text.replace(/^[+-]/, '');
  if (digits.length > MAX_DIGITS) return fail('LIMIT', '4,096자리까지 바꿀 수 있어요.', 'value');
  if (!DIGITS[from]!.test(digits))
    return fail('DIGIT', { 2: '2진수에는 0과 1만 쓸 수 있어요.', 8: '8진수에는 0부터 7까지만 쓸 수 있어요.', 10: '10진수 정수에는 0부터 9까지만 쓸 수 있어요.', 16: '16진수에는 0~9와 A~F만 쓸 수 있어요. 앞의 0x는 빼 주세요.' }[from]!, 'value');
  const size = BigInt(PREFIX[from] + digits);
  const sign = negative && size !== 0n ? '-' : '';
  return { results: Object.fromEntries(RADIXES.map((radix) => [radix, sign + size.toString(radix).toUpperCase()])) };
}
