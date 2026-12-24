import { describe, expect, it } from 'vitest';
import { format } from '../../lib/number';
import { calculate, duration } from './calculate';

const run = (salary: string, days = '5', hours = '8') => {
  const r = calculate({ salary, days, hours });
  return 'error' in r ? r : { second: format(r.second, 2), minute: format(r.minute, 0), hour: format(r.hour, 0), day: format(r.day, 0), always: format(r.always, 2) };
};

describe('초당 연봉', () => {
  it('4,000만 원, 주 5일 하루 8시간', () => expect(run('40000000')).toEqual({ second: '5.34', minute: '321', hour: '19,231', day: '153,846', always: '1.27' }));
  it('설명의 표와 같다', () => {
    expect(['30000000', '50000000', '60000000', '100000000'].map((s) => run(s))).toMatchObject([
      { second: '4.01', hour: '14,423' }, { second: '6.68', hour: '24,038' }, { second: '8.01', hour: '28,846' }, { second: '13.35', hour: '48,077' },
    ]);
  });
  it('근무 조건을 바꿀 수 있고, 하루 24시간 주 7일이면 364일 기준이 된다', () => {
    expect(run('40000000', '4', '7.5')).toMatchObject({ hour: '25,641' });
    expect(run('40000000', '7', '24')).toMatchObject({ second: '1.27' });
  });
  it('잘못된 값은 칸을 가리킨다', () => {
    expect(run('')).toMatchObject({ error: 'INCOMPLETE', field: 'salary' });
    expect(run('0')).toMatchObject({ error: 'RANGE', field: 'salary' });
    expect(run('40000000', '8')).toMatchObject({ error: 'RANGE', field: 'days' });
    expect(run('40000000', '5', '0')).toMatchObject({ error: 'RANGE', field: 'hours' });
  });
  it('걸린 시간 표시', () => expect([0, 59.9, 60, 1872, 7500].map(duration)).toEqual(['0초', '59초', '1분 0초', '31분 12초', '2시간 5분']));
});
