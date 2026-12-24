import { readDate } from '../../lib/date';
import { fail, isFail, type Fail } from '../../lib/fail';

export function calculate({ start, end, inclusive }: { start: string; end: string; inclusive: boolean }): { days: number; weeks: number; rest: number } | Fail {
  const from = readDate(start, 'start', '시작일');
  if (isFail(from)) return from;
  const to = readDate(end, 'end', '종료일');
  if (isFail(to)) return to;
  if (to < from) return fail('ORDER', '종료일이 시작일보다 빨라요.', 'end');
  const days = to - from + (inclusive ? 1 : 0);
  return { days, weeks: Math.floor(days / 7), rest: days % 7 };
}
