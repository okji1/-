import { isFail, type Fail } from '../../lib/fail';
import { readText } from '../../lib/text';

export function calculate({ text: raw }: { text: string }): { text: string; removed: number } | Fail {
  const text = readText(raw);
  if (isFail(text)) return text;
  const result = text.split('\n').map((line) => line.trim().replace(/\s+/gu, ' ')).join('\n');
  return { text: result, removed: text.length - result.length };
}
