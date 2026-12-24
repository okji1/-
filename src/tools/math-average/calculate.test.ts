import { expect, it } from 'vitest';
import { calculate } from './calculate';
import { format } from '../../lib/number';
const run = (text: string) => {
  const r = calculate({ text });
  return 'mean' in r ? [format(r.sum), format(r.mean), format(r.median), r.count] : r.error;
};
it('1 3 8은 평균 4, 중앙값 3', () => expect(run('1 3 8')).toEqual(['12', '4', '3', 3]));
it('짝수 개는 가운데 두 값의 평균', () => expect(run('8\n1\n3 4')).toEqual(['16', '4', '3.5', 4]));
it('소수와 음수를 정확히 더한다', () => expect(run('0.1 0.2 -0.30')).toEqual(['0', '0', '0.1', 3]));
it('쉼표와 빈 입력은 거부', () => {
  expect(run('1,2')).toBe('FORMAT');
  expect(run('  ')).toBe('EMPTY');
});
