import { expect, it } from 'vitest';
import { calculate } from './calculate';
import { format } from '../../lib/number';
const run = (mode: string, a: string, x: string) => {
  const r = calculate({ mode, a, b: x, p: x });
  return 'value' in r ? format(r.value) : r.error;
};
it('80에서 100은 25% 증가', () => expect(run('change', '80', '100')).toBe('25'));
it('비율, 감소, 부분 값', () => {
  expect(run('ratio', '200', '50')).toBe('25');
  expect(run('change', '100', '80')).toBe('−20');
  expect(run('part', '0.3', '10')).toBe('0.03');
  expect(run('ratio', '3', '1')).toBe('33.333333');
});
it('기준이 0 이하면 거부하고, 지수와 쉼표도 거부', () => {
  expect(run('ratio', '0', '1')).toBe('POSITIVE');
  expect(run('change', '-5', '1')).toBe('POSITIVE');
  expect(run('part', '0', '5')).toBe('0');
  for (const bad of ['1e3', '1,000', 'NaN', 'Infinity', '1.', '--1']) expect(run('ratio', bad, '1')).toBe('FORMAT');
});
