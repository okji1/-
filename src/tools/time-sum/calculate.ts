import { parseDuration } from '../../lib/clock';

export const MAX_ROWS = 100;
export type SumError = 'EMPTY' | 'LIMIT' | 'FORMAT';
/** line은 빈 행을 포함한 원문 기준 1부터 센 행 번호. */
export type SumDetail = { minutes: number; count: number } | { error: SumError; line?: number };

export const toLines = (text: string) => text.replace(/\r\n?/g, '\n').split('\n');

export function detail({ text }: { text: string }): SumDetail {
  const rows = toLines(text)
    .map((value, i) => ({ value: value.trim(), line: i + 1 }))
    .filter((row) => row.value !== '');
  if (rows.length === 0) return { error: 'EMPTY' };
  if (rows.length > MAX_ROWS) return { error: 'LIMIT', line: rows[MAX_ROWS]!.line };
  let minutes = 0;
  for (const row of rows) {
    const value = parseDuration(row.value);
    if (value === null) return { error: 'FORMAT', line: row.line };
    minutes += value;
  }
  return { minutes, count: rows.length };
}

export function calculate(input: { text: string }): { minutes: number } | { error: SumError } {
  const result = detail(input);
  return 'error' in result ? { error: result.error } : { minutes: result.minutes };
}
