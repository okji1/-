import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (start: string, end: string, inclusive = false) => calculate({ start, end, inclusive });
it('윤년 2024-02-28부터 03-01까지 2일', () => expect(run('2024-02-28', '2024-03-01')).toEqual({ days: 2, weeks: 0, rest: 2 }));
it('양끝 포함은 하루를 더한다', () => {
  expect(run('2025-01-01', '2025-01-14', true)).toEqual({ days: 14, weeks: 2, rest: 0 });
  expect(run('2025-01-01', '2025-01-01')).toMatchObject({ days: 0 });
});
it('역순과 없는 날짜, 범위 밖을 거부', () => {
  expect(run('2025-01-02', '2025-01-01')).toMatchObject({ error: 'ORDER' });
  expect(run('2025-02-29', '2025-03-01')).toMatchObject({ error: 'DATE', field: 'start' });
  expect(run('1899-12-31', '2025-03-01')).toMatchObject({ error: 'DATE' });
  expect(run('2025-01-01', '2101-01-01')).toMatchObject({ error: 'DATE', field: 'end' });
});
