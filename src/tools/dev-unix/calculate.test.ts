import { expect, it } from 'vitest';
import { calculate, toKst, toUtc } from './calculate';
const date = (value: string, unit = 's') => calculate({ mode: 'to-date', value, unit, iso: '' });
const unix = (iso: string) => calculate({ mode: 'to-unix', value: '', unit: 's', iso });
it('0초는 1970-01-01 09:00 KST', () => {
  expect(date('0')).toEqual({ ms: 0 });
  expect(toKst(0)).toBe('1970-01-01 09:00:00 KST');
  expect(toUtc(0)).toBe('1970-01-01T00:00:00Z');
});
it('초와 밀리초, 음수', () => {
  expect(date('1700000000')).toEqual({ ms: 1_700_000_000_000 });
  expect(date('1700000000123', 'ms')).toEqual({ ms: 1_700_000_000_123 });
  expect(toUtc(1_700_000_000_123)).toBe('2023-11-14T22:13:20.123Z');
  expect(date('-1')).toEqual({ ms: -1000 });
  expect(date('1700000000000')).toMatchObject({ error: 'RANGE' });
  expect(date('1.5')).toMatchObject({ error: 'INTEGER' });
});
it('시간대가 있는 시각만 받는다', () => {
  expect(unix('1970-01-01T09:00:00+09:00')).toEqual({ ms: 0 });
  expect(unix('2023-11-14T22:13:20.5Z')).toEqual({ ms: 1_700_000_000_500 });
  expect(unix('1969-12-31 19:00-05:00')).toEqual({ ms: 0 });
  expect(unix('1970-01-01T09:00:00')).toMatchObject({ error: 'ZONE' });
  expect(unix('2025-02-29T00:00:00Z')).toMatchObject({ error: 'DATE' });
  expect(unix('2025-01-01T24:00:00Z')).toMatchObject({ error: 'FORMAT' });
});
