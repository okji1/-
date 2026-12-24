import { expect, it } from 'vitest';
import { calculate } from './calculate';
it('1:30:00을 1.5배속으로 보면 1시간', () => expect(calculate({ length: '1:30:00', rate: '1.5' })).toEqual({ seconds: 3600, original: 5400, saved: 1800 }));
it('초는 반올림하고, 느리면 늘어난다', () => {
  expect(calculate({ length: '0:00:10', rate: '3' })).toMatchObject({ seconds: 3 });
  expect(calculate({ length: '0:00:05', rate: '2' })).toMatchObject({ seconds: 3 });
  expect(calculate({ length: '1:00:00', rate: '0.5' })).toMatchObject({ seconds: 7200, saved: -3600 });
});
it('배속 0.1~16 밖과 1e1은 거부', () => {
  for (const rate of ['0', '0.09', '16.01', '-1']) expect(calculate({ length: '1:00:00', rate })).toMatchObject({ error: 'RANGE' });
  expect(calculate({ length: '1:00:00', rate: '1e1' })).toMatchObject({ error: 'FORMAT' });
  expect(calculate({ length: '30:00', rate: '1' })).toMatchObject({ error: 'FORMAT' });
});
