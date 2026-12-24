import { parseHms } from '../../lib/clock';
import { fail, isFail, type Fail } from '../../lib/fail';
import { compare, div, parseNumber, rat, readNumber, round } from '../../lib/number';

export function calculate({ length, rate }: { length: string; rate: string }): { seconds: number; original: number; saved: number } | Fail {
  if (!length) return fail('INCOMPLETE', '영상 길이를 입력해 주세요.', 'length');
  const original = parseHms(length);
  if (original === null) return fail('FORMAT', '1시간 30분이면 1:30:00처럼 시:분:초로 입력해 주세요.', 'length');
  const speed = readNumber(rate, 'rate', '배속');
  if (isFail(speed)) return speed;
  if (compare(speed, parseNumber('0.1')!) < 0 || compare(speed, rat(16)) > 0) return fail('RANGE', '배속은 0.1부터 16까지 입력할 수 있어요.', 'rate');
  const seconds = Number(round(div(rat(original), speed)));
  return { seconds, original, saved: original - seconds };
}
