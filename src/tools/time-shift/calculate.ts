import { DAY, formatClock, parseClock, parseDuration } from '../../lib/clock';
import { fail, type Fail } from '../../lib/fail';

export function calculate({ start, work, rest }: { start: string; work: string; rest: string }): { time: string; day: number; total: number } | Fail {
  if (!start) return fail('INCOMPLETE', '출근 시각을 입력해 주세요.', 'start');
  const from = parseClock(start);
  if (from === null) return fail('FORMAT', '00:00부터 23:59까지, 09:30처럼 입력해 주세요.', 'start');
  if (!work) return fail('INCOMPLETE', '일할 시간을 입력해 주세요.', 'work');
  const minutes = parseDuration(work);
  if (minutes === null) return fail('FORMAT', '8시간이면 8:00처럼 시간과 분으로 입력해 주세요.', 'work');
  const pause = rest.trim() === '' ? 0 : /^\d{1,4}$/.test(rest.trim()) ? Number(rest) : null;
  if (pause === null) return fail('FORMAT', '휴게시간은 60처럼 분 단위 정수로 입력해 주세요.', 'rest');
  const total = minutes + pause;
  if (total > DAY) return fail('OVER_DAY', '근무와 휴게를 더해 24시간을 넘을 수 없어요. 값을 줄여 주세요.', 'work');
  return { time: formatClock((from + total) % DAY), day: Math.floor((from + total) / DAY), total };
}
