import { fail, isFail, type Fail } from '../../lib/fail';
import { readText } from '../../lib/text';

export const MAX_DIFF_LINES = 1000;
export type Edit = [kind: '-' | '+' | ' ', line: string];

export function calculate({ before, after }: { before: string; after: string }): { edits: Edit[]; added: number; removed: number } | Fail {
  if (before === '' && after === '') return fail('EMPTY', '비교할 글을 입력해 주세요.', 'before');
  const sides: string[][] = [];
  for (const [raw, field] of [[before, 'before'], [after, 'after']] as const) {
    const text = raw === '' ? '' : readText(raw, field);
    if (isFail(text)) return text;
    const lines = text === '' ? [] : text.split('\n');
    if (lines.length > MAX_DIFF_LINES) return fail('LIMIT', '한쪽에 1,000줄까지 비교할 수 있어요.', field);
    sides.push(lines);
  }
  const [a, b] = sides as [string[], string[]];

  // 줄을 번호로 바꿔 최장 공통 부분열을 구한다. 남는 줄이 최단 편집이 된다.
  const ids = new Map<string, number>();
  const encode = (line: string) => ids.get(line) ?? (ids.set(line, ids.size), ids.size - 1);
  const x = a.map(encode);
  const y = b.map(encode);
  const width = y.length + 1;
  const best = new Uint16Array((x.length + 1) * width);
  for (let i = x.length - 1; i >= 0; i--)
    for (let j = y.length - 1; j >= 0; j--)
      best[i * width + j] = x[i] === y[j] ? best[(i + 1) * width + j + 1]! + 1 : Math.max(best[(i + 1) * width + j]!, best[i * width + j + 1]!);

  const edits: Edit[] = [];
  let i = 0;
  let j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) edits.push([' ', a[i]!]), i++, j++;
    else if (i < x.length && (j === y.length || best[(i + 1) * width + j]! >= best[i * width + j + 1]!)) edits.push(['-', a[i++]!]);
    else edits.push(['+', b[j++]!]);
  }
  const common = best[0]!;
  return { edits, added: y.length - common, removed: x.length - common };
}
