import { expect, it } from 'vitest';
import { calculate } from './calculate';
import { format } from '../../lib/number';
const run = (mode: string, value: string) => {
  const r = calculate({ mode, value });
  return 'value' in r ? format(r.value) : r.error;
};
it('100㎡는 30.25평', () => expect(run('to-pyeong', '100')).toBe('30.25'));
it('평에서 ㎡, 음수 거부', () => {
  expect(run('to-meter', '30.25')).toBe('100');
  expect(run('to-meter', '1')).toBe('3.305785');
  expect(run('to-pyeong', '-1')).toBe('RANGE');
});
