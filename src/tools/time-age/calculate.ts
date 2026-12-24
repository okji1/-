import { formatDate, readDate } from '../../lib/date';
import { fail, isFail, type Fail } from '../../lib/fail';

export function calculate({ birth, base }: { birth: string; base: string }): { age: number; yearAge: number; days: number } | Fail {
  const born = readDate(birth, 'birth', '생년월일');
  if (isFail(born)) return born;
  const on = readDate(base, 'base', '기준일');
  if (isFail(on)) return on;
  if (born > on) return fail('FUTURE', '생년월일이 기준일보다 늦어요. 두 날짜를 확인해 주세요.', 'birth');
  const a = formatDate(born);
  const b = formatDate(on);
  const yearAge = Number(b.slice(0, 4)) - Number(a.slice(0, 4));
  // 2월 29일생은 평년에 '02-28' < '02-29'라서 3월 1일에 한 살 늘어난다.
  return { age: yearAge - (b.slice(5) < a.slice(5) ? 1 : 0), yearAge, days: on - born };
}
