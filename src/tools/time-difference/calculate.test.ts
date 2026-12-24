import { expect, it } from 'vitest';
import { calculate } from './calculate';

it('빈 쌍은 EMPTY, 형식 오류가 순서 오류보다 먼저다', () => {
  expect(calculate({ start: '', end: '', nextDay: false })).toEqual({ error: 'EMPTY' });
  expect(calculate({ start: '23:00', end: '9:00', nextDay: false })).toEqual({ error: 'FORMAT' });
  expect(calculate({ start: '09:00', end: '09:01', nextDay: true })).toEqual({ error: 'OVER_DAY' });
});
