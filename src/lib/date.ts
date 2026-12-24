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
