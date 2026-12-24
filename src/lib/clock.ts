/** 시간대·서머타임을 쓰지 않는 벽시계 분 단위 연산. */
export const DAY = 1440;

const CLOCK = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DURATION = /^(\d{1,3}):([0-5]\d)$/;

/** 00:00~23:59 → 분. 형식이 다르면 null. */
export function parseClock(text: string): number | null {
  const m = CLOCK.exec(text);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** 0:00~999:59 → 분. 형식이 다르면 null. */
export function parseDuration(text: string): number | null {
  const m = DURATION.exec(text);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

const two = (n: number) => String(n).padStart(2, '0');

export const formatClock = (minutes: number) => `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;

/** 8시간 0분 */
export const formatLong = (minutes: number) => `${group(Math.floor(minutes / 60))}시간 ${minutes % 60}분`;

/** 8시간, 30분, 7시간 30분, 0분 */
export function formatShort(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}분`;
  return m === 0 ? `${group(h)}시간` : `${group(h)}시간 ${m}분`;
}

/** 분÷60을 소수 둘째 자리로 사사오입하고 뒤의 0을 뗀다. 정수 연산이라 이진 소수 오차가 없다. */
export function decimalHours(minutes: number): string {
  const hundredths = Math.floor((minutes * 100 + 30) / 60);
  const whole = Math.floor(hundredths / 100);
  const rest = two(hundredths % 100).replace(/0+$/, '');
  return rest ? `${group(whole)}.${rest}` : group(whole);
}

export const group = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

/** 입력칸을 떠날 때 숫자만 친 값을 시각으로 바꾼다. 900 → 09:00, 9 → 09:00 */
export function tidyClock(raw: string): string {
  const text = raw.normalize('NFKC').trim();
  const pair = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (pair) return `${pair[1]!.padStart(2, '0')}:${pair[2]}`;
  if (/^\d{1,2}$/.test(text)) return `${text.padStart(2, '0')}:00`;
  if (/^\d{3,4}$/.test(text)) return `${text.slice(0, -2).padStart(2, '0')}:${text.slice(-2)}`;
  return text;
}

/** 입력 중 네 자리를 채우면 콜론을 넣는다. 0900 → 09:00 */
export const typeClock = (raw: string) => (/^\d{4}$/.test(raw) ? `${raw.slice(0, 2)}:${raw.slice(2)}` : raw);

/** 130 → 1:30, 10030 → 100:30. 두 자리 이하는 시간인지 분인지 모호해 그대로 둔다. */
export function tidyDuration(raw: string): string {
  const text = raw.normalize('NFKC').trim();
  return /^\d{3,5}$/.test(text) ? `${Number(text.slice(0, -2))}:${text.slice(-2)}` : text;
}

/** H:MM:SS → 초. 형식이 다르면 null. */
export function parseHms(text: string): number | null {
  const m = /^(\d{1,3}):([0-5]\d):([0-5]\d)$/.exec(text);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
}

export function formatSeconds(total: number): string {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h && `${group(h)}시간`, m && `${m}분`, s && `${s}초`].filter(Boolean).join(' ') || '0초';
}

/** 13000 → 1:30:00 */
export function tidyHms(raw: string): string {
  const text = raw.normalize('NFKC').trim();
  return /^\d{5,7}$/.test(text) ? `${Number(text.slice(0, -4))}:${text.slice(-4, -2)}:${text.slice(-2)}` : text;
}
