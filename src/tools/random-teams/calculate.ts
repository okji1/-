import { isFail, type Fail } from '../../lib/fail';
import { readNumber } from '../../lib/number';
import { readNames, secureBelow, shuffle, type Below } from '../../lib/random';

export function calculate({ names: text, teams: raw }: { names: string; teams: string }, below: Below = secureBelow): { teams: string[][] } | Fail {
  const names = readNames(text, 2);
  if (isFail(names)) return names;
  const n = readNumber(raw, 'teams', '팀 수', { integer: true, min: 2, max: names.length });
  if (isFail(n)) return n;
  const teams: string[][] = Array.from({ length: Number(n.n / n.d) }, () => []);
  shuffle(names, below).forEach((name, i) => teams[i % teams.length]!.push(name));
  return { teams };
}
