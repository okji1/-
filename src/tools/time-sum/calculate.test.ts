import { expect, it } from 'vitest';
import { detail } from './calculate';

it('오류 행 번호는 빈 행을 포함한 원문 기준이다', () => {
  expect(detail({ text: '1:00\r\n\r\n 1:60' })).toEqual({ error: 'FORMAT', line: 3 });
  expect(detail({ text: '0:01\n'.repeat(100) })).toEqual({ minutes: 100, count: 100 });
  expect(detail({ text: '-1:00' })).toEqual({ error: 'FORMAT', line: 1 });
  expect(detail({ text: '\uFF11:00' })).toEqual({ error: 'FORMAT', line: 1 });
  expect(detail({ text: ' \n ' })).toEqual({ error: 'EMPTY' });
});
