import { isFail, type Fail } from '../../lib/fail';
import { readNumber } from '../../lib/number';
import { readNames, secureBelow, shuffle, type Below } from '../../lib/random';

export function calculate({ names: text, count }: { names: string; count: string }, below: Below = secureBelow): { winners: string[]; total: number } | Fail {
  const names = readNames(text);
  if (isFail(names)) return names;
  const n = readNumber(count, 'count', '뽑을 인원', { integer: true, min: 1, max: names.length });
  if (isFail(n)) return n;
  return { winners: shuffle(names, below, Number(n.n / n.d)), total: names.length };
}
