import { fail, type Fail } from './fail';

export const MAX_BYTES = 1024 * 1024;
export const toLf = (text: string) => text.replace(/\r\n?/g, '\n');
export const byteLength = (text: string) => new TextEncoder().encode(text).length;

/** 개행을 LF로 통일하고 1MiB 상한을 검사한다. */
export function readText(raw: string, field = 'text', message = '글을 입력해 주세요.'): string | Fail {
  if (raw === '') return fail('EMPTY', message, field);
  const text = toLf(raw);
  if (text.length > MAX_BYTES || byteLength(text) > MAX_BYTES) return tooLong(field);
  return text;
}
export const tooLong = (field = 'text') => fail('LIMIT', '한 번에 1MB까지 처리할 수 있어요. 글을 나눠 주세요.', field);

/** 마지막 줄바꿈은 줄 끝 표시로 보고 따로 떼어 둔다. */
export function splitLines(text: string): { lines: string[]; tail: string } {
  const tail = text.endsWith('\n') && text !== '\n' ? '\n' : '';
  return { lines: (tail ? text.slice(0, -1) : text).split('\n'), tail };
}
