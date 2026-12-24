import { fail, isFail, type Fail } from '../../lib/fail';
import { format, mul, rat, readNumber, round } from '../../lib/number';

export function calculate({ mode, clock, hours }: { mode: string; clock: string; hours: string }): { minutes: number; decimal: string } | Fail {
  if (mode === 'to-clock') {
    const value = readNumber(hours, 'hours', '소수 시간', { min: 0, max: 100000 });
    if (isFail(value)) return value;
    return { minutes: Number(round(mul(value, rat(60)))), decimal: format(value) };
  }
  if (!clock) return fail('INCOMPLETE', '시간과 분을 입력해 주세요.', 'clock');
  const m = /^(\d{1,6}):([0-5]\d)$/.exec(clock);
  if (!m) return fail('FORMAT', '7시간 30분이면 7:30처럼 입력해 주세요. 분은 00~59입니다.', 'clock');
  const minutes = Number(m[1]) * 60 + Number(m[2]);
  return { minutes, decimal: format(rat(minutes, 60)) };
}
