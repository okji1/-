import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (start: string, work: string, rest = '') => calculate({ start, work, rest });
it('09:00에 8시간 근무와 휴게 60분이면 18:00', () => expect(run('09:00', '8:00', '60')).toMatchObject({ time: '18:00', day: 0 }));
it('자정을 넘기면 다음 날, 합계 1440분까지 허용', () => {
  expect(run('22:00', '8:00', '30')).toMatchObject({ time: '06:30', day: 1 });
  expect(run('09:00', '23:00', '60')).toMatchObject({ time: '09:00', day: 1 });
  expect(run('09:00', '23:00', '61')).toMatchObject({ error: 'OVER_DAY' });
});
it('형식 오류', () => {
  expect(run('', '8:00')).toMatchObject({ error: 'INCOMPLETE', field: 'start' });
  expect(run('09:00', '8')).toMatchObject({ error: 'FORMAT', field: 'work' });
  expect(run('09:00', '8:00', '-1')).toMatchObject({ error: 'FORMAT', field: 'rest' });
});
