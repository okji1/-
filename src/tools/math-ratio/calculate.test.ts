import { expect, it } from 'vitest';
import { calculate } from './calculate';
import { format } from '../../lib/number';
const run = (a: string, b: string, c: string) => {
  const r = calculate({ a, b, c });
  return 'x' in r ? format(r.x) : r.error;
};
it('2:3 = 8:12', () => expect(run('2', '3', '8')).toBe('12'));
it('소수와 음수, A=0 거부', () => {
  expect(run('0.5', '1', '3')).toBe('6');
  expect(run('-2', '3', '4')).toBe('−6');
  expect(run('0', '3', '8')).toBe('ZERO');
  expect(run('2', '3', '')).toBe('INCOMPLETE');
});
