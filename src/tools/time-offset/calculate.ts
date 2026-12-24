import { DAY, formatClock, parseClock, parseDuration } from '../../lib/clock';
import { fail, type Fail } from '../../lib/fail';

export function calculate({ base, sign, span }: { base: string; sign: string; span: string }): { time: string; day: number } | Fail {
  if (!base) return fail('INCOMPLETE', '기준 시각을 입력해 주세요.', 'base');
  const from = parseClock(base);
  if (from === null) return fail('FORMAT', '00:00부터 23:59까지, 09:30처럼 입력해 주세요.', 'base');
  if (!span) return fail('INCOMPLETE', '더하거나 뺄 시간을 입력해 주세요.', 'span');
  const minutes = parseDuration(span);
  if (minutes === null) return fail('FORMAT', '20분이면 0:20, 1시간 반이면 1:30처럼 입력해 주세요.', 'span');
  const moved = from + (sign === '-' ? -minutes : minutes);
  // 내림 나눗셈이라 음수도 전날 이전으로 바르게 넘어간다.
  const day = Math.floor(moved / DAY);
  return { time: formatClock(moved - day * DAY), day };
}

export const dayLabel = (day: number) =>
  day === 0 ? '같은 날' : day === -1 ? '전날' : day === 1 ? '다음 날' : day < 0 ? `${-day}일 전` : `${day}일 뒤`;
