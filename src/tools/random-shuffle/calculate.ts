import { isFail, type Fail } from '../../lib/fail';
import { readNames, secureBelow, shuffle, type Below } from '../../lib/random';

export function calculate({ names: text }: { names: string }, below: Below = secureBelow): { order: string[] } | Fail {
  const names = readNames(text, 2);
  return isFail(names) ? names : { order: shuffle(names, below) };
}
