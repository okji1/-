import { fail, josa, type Fail } from './fail';

/** 날짜를 UTC 자정 기준 일련번호로만 다룬다. 시간대에 따라 하루가 밀리지 않는다. */
const MS = 86_400_000;
const FIRST = Date.UTC(1900, 0, 1) / MS;
const LAST = Date.UTC(2100, 11, 31) / MS;
export const inRange = (day: number) => Number.isInteger(day) && day >= FIRST && day <= LAST;

/** 실제로 있는 1900~2100년 날짜만 받는다. 2월 30일을 3월로 바꿔 주지 않는다. */
export function parseDate(text: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const day = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / MS;
  return inRange(day) && formatDate(day) === m[0] ? day : null;
}

/** from부터 on까지 꽉 찬 개월 수. 해당 날짜가 없는 달은 다음 달 1일에 한 달이 찬다. */
export function fullMonths(from: number, on: number): number {
  const [y1, m1, d1] = formatDate(from).split('-').map(Number) as [number, number, number];
  const [y2, m2, d2] = formatDate(on).split('-').map(Number) as [number, number, number];
  return (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0);
}

/** from에서 꽉 찬 n개월이 되는 날. fullMonths와 짝이 맞는다. */
export function afterMonths(from: number, n: number): number {
  const [y, m, d] = formatDate(from).split('-').map(Number) as [number, number, number];
  const first = Date.UTC(y, m - 1 + n, 1) / MS;
  const last = Date.UTC(y, m + n, 0) / MS;
  return Math.min(first + d - 1, last + 1);
}

export const formatDate = (day: number) => new Date(day * MS).toISOString().slice(0, 10);
/** 0=일요일 … 6=토요일 */
export const weekday = (day: number) => (((day + 4) % 7) + 7) % 7;
export const weekdayName = (day: number) => `${'일월화수목금토'[weekday(day)]}요일`;
export const longDate = (day: number) => {
  const [y, m, d] = formatDate(day).split('-').map(Number);
  return `${y}년 ${m}월 ${d}일`;
};

/** 서울 기준 오늘. */
export const todayInSeoul = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

export function readDate(raw: string, field: string, label: string): number | Fail {
  if (!raw.trim()) return fail('INCOMPLETE', `${josa(label, '을', '를')} 골라 주세요.`, field);
  return parseDate(raw) ?? fail('DATE', '1900년부터 2100년 사이의 실제 날짜를 입력해 주세요.', field);
}
