import { inRange, parseDate } from '../../lib/date';
import { fail, isFail, type Fail } from '../../lib/fail';
import { readNumber } from '../../lib/number';

const DAY_MS = 86_400_000;

export function calculate(v: { mode: string; value: string; unit: string; iso: string }): { ms: number } | Fail {
  if (v.mode !== 'to-unix') {
    const value = readNumber(v.value, 'value', '유닉스 시간', { integer: true });
    if (isFail(value)) return value;
    const ms = (value.n / value.d) * (v.unit === 'ms' ? 1n : 1000n);
    if (ms < -(10n ** 14n) || ms > 10n ** 14n || !inRange(Math.floor(Number(ms) / DAY_MS)))
      return fail('RANGE', `1900년부터 2100년 사이만 바꿀 수 있어요. 단위가 ${v.unit === 'ms' ? '밀리초' : '초'}가 맞는지 확인해 주세요.`, 'value');
    return { ms: Number(ms) };
  }
  const text = v.iso.trim();
  if (!text) return fail('INCOMPLETE', '날짜와 시각을 입력해 주세요.', 'iso');
  const m = /^(\d{4}-\d{2}-\d{2})[T ]([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.(\d{1,3}))?)?(Z|[+-](?:0\d|1[0-4]):[0-5]\d)?$/.exec(text);
  if (!m) return fail('FORMAT', '1970-01-01T09:00:00+09:00처럼 입력해 주세요.', 'iso');
  if (!m[6]) return fail('ZONE', '시간대가 없으면 시각을 정할 수 없어요. 끝에 Z(UTC)나 +09:00(한국)을 붙여 주세요.', 'iso');
  const day = parseDate(m[1]!);
  if (day === null) return fail('DATE', '1900년부터 2100년 사이의 실제 날짜를 입력해 주세요.', 'iso');
  const zone = m[6] === 'Z' ? 0 : (m[6][0] === '-' ? -1 : 1) * (Number(m[6].slice(1, 3)) * 60 + Number(m[6].slice(4)));
  const clock = (Number(m[2]) * 60 + Number(m[3]) - zone) * 60_000 + Number(m[4] ?? 0) * 1000 + Number((m[5] ?? '').padEnd(3, '0'));
  return { ms: day * DAY_MS + clock };
}

export const toUtc = (ms: number) => new Date(ms).toISOString().replace('.000Z', 'Z');
/** 한국 표준시(UTC+9 고정). */
export const toKst = (ms: number) => `${new Date(ms + 9 * 3_600_000).toISOString().replace('T', ' ').replace(/(\.000)?Z$/, '')} KST`;
