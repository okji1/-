export interface Fail {
  error: string;
  message: string;
  field?: string;
}
export const fail = (error: string, message: string, field?: string): Fail => ({ error, message, field });
export const isFail = (value: unknown): value is Fail => typeof value === 'object' && value !== null && 'error' in value;

/** 받침에 맞는 조사. josa('가격', '을', '를') → 가격을 */
export function josa(word: string, withFinal: string, without: string): string {
  const last = word.slice(-1);
  // 알파벳은 읽는 소리를 따른다. L, M, N, R만 받침으로 끝난다.
  if (/[a-z]/i.test(last)) return word + (/[lmnr]/i.test(last) ? withFinal : without);
  const code = last.charCodeAt(0) - 0xac00;
  return word + (code >= 0 && code <= 11171 && code % 28 === 0 ? without : withFinal);
}
