import { fail, type Fail } from '../../lib/fail';
import { add, compare, div, parseNumber, rat, type Rat } from '../../lib/number';

export const MAX_NUMBERS = 10_000;

export function calculate({ text }: { text: string }): { sum: Rat; mean: Rat; median: Rat; count: number } | Fail {
  const words = text.trim() ? text.trim().split(/\s+/) : [];
  if (!words.length) return fail('EMPTY', '숫자를 공백이나 줄바꿈으로 나눠 입력해 주세요.', 'text');
  if (words.length > MAX_NUMBERS) return fail('LIMIT', '숫자는 10,000개까지 넣을 수 있어요.', 'text');
  const values: Rat[] = [];
  for (const [i, word] of words.entries()) {
    const value = parseNumber(word);
    if (!value) return fail('FORMAT', `${i + 1}번째 값 ‘${word.slice(0, 20)}’은 숫자로 읽을 수 없어요. 쉼표 대신 공백으로 나눠 주세요.`, 'text');
    values.push(value);
  }
  // 분모를 맞춰 더해 숫자가 많아도 분수가 커지지 않게 한다.
  const d = values.reduce((max, v) => (v.d > max ? v.d : max), 1n);
  const sum = rat(values.reduce((total, v) => total + v.n * (d / v.d), 0n), d);
  const sorted = [...values].sort(compare);
  const half = sorted.length >> 1;
  const median = sorted.length % 2 ? sorted[half]! : div(add(sorted[half - 1]!, sorted[half]!), rat(2));
  return { sum, mean: div(sum, rat(values.length)), median, count: values.length };
}
