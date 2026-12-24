import { type Fail, isFail } from '../../lib/fail';
import { byteLength, readText } from '../../lib/text';

export interface Counts { characters: number; withoutSpaces: number; bytes: number; lines: number }

/** 화면에 보이는 한 글자(자소 묶음)를 하나로 센다. */
export function graphemes(text: string): number {
  // 한글 음절과 ASCII만 있으면 코드 단위 수와 같다. 긴 글에서 훨씬 빠르다.
  if (/^[\n\x20-\x7e\uac00-\ud7a3]*$/.test(text)) return text.length;
  let count = 0;
  for (const _ of new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(text)) count++;
  return count;
}

export function calculate({ text: raw }: { text: string }): Counts | Fail {
  if (raw === '') return { characters: 0, withoutSpaces: 0, bytes: 0, lines: 0 };
  const text = readText(raw);
  if (isFail(text)) return text;
  return {
    characters: graphemes(text),
    withoutSpaces: graphemes(text.replace(/\p{White_Space}+/gu, '')),
    bytes: byteLength(text),
    lines: text.split('\n').length,
  };
}
