import { isFail, type Fail } from '../../lib/fail';
import { readText, splitLines } from '../../lib/text';

export function calculate({ text: raw }: { text: string }): { text: string; removed: number; kept: number } | Fail {
  const text = readText(raw);
  if (isFail(text)) return text;
  const { lines, tail } = splitLines(text);
  const unique = [...new Set(lines)];
  return { text: unique.join('\n') + tail, removed: lines.length - unique.length, kept: unique.length };
}
