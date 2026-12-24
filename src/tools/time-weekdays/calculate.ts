import { parseDate, readDate, weekday } from '../../lib/date';
import { fail, isFail, type Fail } from '../../lib/fail';

const isWeekday = (day: number) => weekday(day) !== 0 && weekday(day) !== 6;

export function calculate({ start, end, except }: { start: string; end: string; except: string }): { count: number; weekdays: number; removed: number; total: number } | Fail {
  const from = readDate(start, 'start', '시작일');
  if (isFail(from)) return from;
  const to = readDate(end, 'end', '종료일');
  if (isFail(to)) return to;
  if (to < from) return fail('ORDER', '종료일이 시작일보다 빨라요.', 'end');

  const skipped = new Set<number>();
  for (const [i, line] of except.split(/\r\n?|\n/).entries()) {
    if (!line.trim()) continue;
    const day = parseDate(line);
    if (day === null) return fail('DATE', `제외일 ${i + 1}번째 줄을 2025-01-28처럼 실제 날짜로 고쳐 주세요.`, 'except');
    // 기간 밖, 주말, 중복은 빼지 않는다.
    if (day >= from && day <= to && isWeekday(day)) skipped.add(day);
  }
  const total = to - from + 1;
  let weekdays = Math.floor(total / 7) * 5;
  for (let day = from + Math.floor(total / 7) * 7; day <= to; day++) if (isWeekday(day)) weekdays++;
  return { count: weekdays - skipped.size, weekdays, removed: skipped.size, total };
}
