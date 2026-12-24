import { expect, it } from 'vitest';
import { calculate, detail, type Shift } from './calculate';

const day: Shift = { start: '09:00', end: '18:00', nextDay: false, breakMinutes: 60 };
const night: Shift = { start: '22:00', end: '06:00', nextDay: true, breakMinutes: 30 };
const blank: Shift = { start: '', end: '', nextDay: false, breakMinutes: 0 };

it('명세의 주간 예시: 39시간 30분, 근무 5일, 휴게 270분', () => {
  expect(detail({ days: { mon: day, tue: day, wed: day, thu: day, fri: night } })).toEqual({
    minutes: 2370,
    workedDays: 5,
    breakMinutes: 270,
    perDay: { mon: 480, tue: 480, wed: 480, thu: 480, fri: 450 },
  });
});
it('빈 행은 건너뛰고, 휴게나 익일만 적은 행은 INCOMPLETE', () => {
  expect(calculate({ days: { mon: blank } })).toEqual({ error: 'EMPTY' });
  expect(calculate({ days: { mon: day, tue: blank } })).toEqual({ minutes: 480 });
  expect(calculate({ days: { mon: { ...blank, nextDay: true } } })).toEqual({ error: 'INCOMPLETE' });
  expect(calculate({ days: { mon: { ...blank, breakMinutes: 10 } } })).toEqual({ error: 'INCOMPLETE' });
});
it('실근무 0분인 날은 근무일로 세지 않고, 길이 0 구간은 겹침에서 뺀다', () => {
  const zero: Shift = { start: '05:00', end: '05:00', nextDay: false, breakMinutes: 0 };
  expect(detail({ days: { mon: night, tue: zero } })).toMatchObject({ minutes: 450, workedDays: 1 });
});
it('일요일 야간은 같은 표의 월요일과 겹침 비교하지 않는다', () => {
  expect(calculate({ days: { mon: { ...day, start: '05:00' }, sun: night } })).toEqual({ minutes: 1170 });
  expect(calculate({ days: { mon: { ...day, breakMinutes: 1.5 } } })).toEqual({ error: 'BREAK' });
  expect(calculate({ days: { mon: { ...day, breakMinutes: NaN } } })).toEqual({ error: 'BREAK' });
});
