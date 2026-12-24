import { isFail, type Fail } from '../../lib/fail';
import { readText } from '../../lib/text';

export function calculate({ text: raw, mode }: { text: string; mode: string }): { text: string; changed: number } | Fail {
  const text = readText(raw);
  if (isFail(text)) return text;
  let changed = 0;
  const flip = (c: string) => (changed++, String.fromCharCode(c.charCodeAt(0) ^ 32));
  return { text: text.replace(mode === 'lower' ? /[A-Z]/g : /[a-z]/g, flip), changed };
}
