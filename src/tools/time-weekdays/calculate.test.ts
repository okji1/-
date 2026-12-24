import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (start: string, end: string, except = '') => calculate({ start, end, except });
it('2025-01-03부터 06까지 평일 2일', () => expect(run('2025-01-03', '2025-01-06')).toMatchObject({ count: 2, total: 4 }));
it('제외일은 중복·주말·기간 밖을 빼지 않는다', () => {
  expect(run('2025-01-01', '2025-01-31', '2025-01-28\n2025-01-28\n\n2025-01-04\n2025-02-03')).toMatchObject({ weekdays: 23, removed: 1, count: 22 });
});
it('하루씩 센 결과와 같다', () => {
  for (let n = 0; n < 30; n++) {
    const end = new Date(Date.UTC(2025, 0, 1 + n));
    let slow = 0;
    for (let i = 0; i <= n; i++) if (![0, 6].includes(new Date(Date.UTC(2025, 0, 1 + i)).getUTCDay())) slow++;
    expect(run('2025-01-01', end.toISOString().slice(0, 10))).toMatchObject({ count: slow });
  }
});
it('잘못된 제외일은 줄 번호를 알린다', () => {
  expect(run('2025-01-01', '2025-01-31', '2025-01-28\n1/29')).toMatchObject({ error: 'DATE', field: 'except', message: expect.stringContaining('2번째 줄') });
  expect(run('2025-02-01', '2025-01-31')).toMatchObject({ error: 'ORDER' });
});
