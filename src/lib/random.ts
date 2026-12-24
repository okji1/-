import { fail, type Fail } from './fail';
import { toLf } from './text';

/** 0 이상 n 미만의 균등한 정수. */
export type Below = (n: number) => number;
const SPAN = 2 ** 32;

/** Web Crypto 난수에서 나머지 연산의 치우침을 만드는 끝부분을 버린다. */
export function makeBelow(next: () => number): Below {
  return (n) => {
    const limit = SPAN - (SPAN % n);
    let value = next();
    while (value >= limit) value = next();
    return value % n;
  };
}

export const secureBelow: Below = makeBelow(() => crypto.getRandomValues(new Uint32Array(1))[0]!);

/** Fisher–Yates. count를 주면 앞의 count개만 확정한다. */
export function shuffle<T>(items: readonly T[], below: Below, count = items.length): T[] {
  const list = [...items];
  for (let i = 0; i < Math.min(count, list.length - 1); i++) {
    const j = i + below(list.length - i);
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list.slice(0, count);
}

export const MAX_NAMES = 1000;

export function readNames(text: string, min = 1): string[] | Fail {
  const names = toLf(text).split('\n').map((name) => name.trim()).filter(Boolean);
  if (!names.length) return fail('EMPTY', '이름을 한 줄에 하나씩 입력해 주세요.', 'names');
  if (names.length < min) return fail('FEW', `${min}명 이상 입력해 주세요.`, 'names');
  if (names.length > MAX_NAMES) return fail('LIMIT', '한 번에 1,000명까지 넣을 수 있어요.', 'names');
  const seen = new Set<string>();
  const twice = new Set<string>();
  for (const name of names) (seen.has(name) ? twice : seen).add(name);
  if (twice.size) {
    const shown = [...twice].slice(0, 3).map((n) => `‘${n}’`).join(', ');
    return fail('DUPLICATE', `${shown}${twice.size > 3 ? ` 외 ${twice.size - 3}개` : ''} 이름이 겹쳐요. ‘민수A’, ‘민수B’처럼 구분해 주세요.`, 'names');
  }
  return names;
}
