export interface Fail {
  error: string;
  message: string;
  field?: string;
}
export const fail = (error: string, message: string, field?: string): Fail => ({ error, message, field });
export const isFail = (value: unknown): value is Fail => typeof value === 'object' && value !== null && 'error' in value;

/** 받침에 맞는 조사. josa('가격', '을', '를') → 가격을 */
export function josa(word: string, withFinal: string, without: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (code >= 0 && code <= 11171 && code % 28 === 0 ? without : withFinal);
}
