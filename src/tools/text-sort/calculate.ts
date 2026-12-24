import { isFail, type Fail } from '../../lib/fail';
import { readText, splitLines } from '../../lib/text';

const collator = new Intl.Collator('ko-KR', { numeric: true });

export function calculate({ text: raw, order }: { text: string; order: string }): { text: string; lines: number } | Fail {
  const text = readText(raw);
  if (isFail(text)) return text;
  const { lines, tail } = splitLines(text);
  // 비교 순서만 뒤집어, 내림차순에서도 같은 값은 원래 순서를 지킨다.
  const sorted = [...lines].sort(order === 'desc' ? (a, b) => collator.compare(b, a) : collator.compare);
  return { text: sorted.join('\n') + tail, lines: lines.length };
}
