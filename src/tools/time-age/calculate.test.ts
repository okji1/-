import { expect, it } from 'vitest';
import { calculate } from './calculate';
const age = (birth: string, base: string) => {
  const r = calculate({ birth, base });
  return 'age' in r ? r.age : r.error;
};
it('2000-12-01생은 2025-11-30에 24세, 생일에 25세', () => {
  expect(age('2000-12-01', '2025-11-30')).toBe(24);
  expect(age('2000-12-01', '2025-12-01')).toBe(25);
});
it('2월 29일생은 평년 3월 1일에 늘어난다', () => {
  expect(age('2004-02-29', '2025-02-28')).toBe(20);
  expect(age('2004-02-29', '2025-03-01')).toBe(21);
  expect(age('2004-02-29', '2024-02-29')).toBe(20);
});
it('태어난 날은 0세, 미래 생일은 거부', () => {
  expect(age('2025-01-01', '2025-01-01')).toBe(0);
  expect(age('2025-01-02', '2025-01-01')).toBe('FUTURE');
});
