import { expect, it } from 'vitest';
import { calculate } from './calculate';
import { formatDate } from '../../lib/date';
const run = (base: string, mode: string, count: string) => {
  const r = calculate({ base, mode, count });
  return 'day' in r ? formatDate(r.day) : r.error;
};
it('2024-01-01의 100일째는 04-09', () => expect(run('2024-01-01', 'anniversary', '100')).toBe('2024-04-09'));
it('더하기와 빼기', () => {
  expect(run('2024-01-01', 'add', '100')).toBe('2024-04-10');
  expect(run('2024-03-01', 'subtract', '1')).toBe('2024-02-29');
  expect(run('2024-01-01', 'anniversary', '1')).toBe('2024-01-01');
});
it('기념일 0일째, 소수, 범위를 벗어난 결과는 거부', () => {
  expect(run('2024-01-01', 'anniversary', '0')).toBe('RANGE');
  expect(run('2024-01-01', 'add', '1.5')).toBe('INTEGER');
  expect(run('2100-12-31', 'add', '1')).toBe('OUT_OF_RANGE');
  expect(run('1900-01-01', 'subtract', '1')).toBe('OUT_OF_RANGE');
});
